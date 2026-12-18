import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { ExternalLink, FileText, Inbox, MessageCircle, Phone, UserCheck } from "lucide-react";
import {
  assignFreelancerToWork,
  fetchAssignmentsForWork,
  fetchFreelancerProfiles,
} from "../../api/freelancerApi";
import useFreelanceWorks, { useFreelancers } from "../../hooks/useFreelance";
import { apiMessage, formatINR, isOwner, normalizeAssignment } from "../../utils/freelancer";
import { normalizeProposals } from "../../utils/proposals";
import Pagination from "../Freelance/Pagination";
import { toWhatsAppUrl } from "../../utils/booking";
import "../Freelance/Freelance.css";
import "../Freelance/FreelancerExtras.css";
import "./MyFreelanceWork.css";
import "./WorkProposals.css";

const PAGE_SIZE = 3; // proposals shown on one page

const day = (d) =>
  d ? new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "";

const initials = (n = "") =>
  n.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "F";

/**
 * Vendor profile: proposals freelancers sent for MY works.
 *   GET /freelancer-profiles   -> every proposal
 *   works + their assignments  -> from useFreelanceWorks (same data as the work pages)
 * Only proposals whose work belongs to the logged-in vendor are shown.
 *
 * "Assign" on a proposal:
 *   POST /freelancer-assign-work { freelancer_work_id, user_id }
 *   GET  /freelancer-assignments?freelancer_work_id=<id>   (read the saved assignment back)
 * then the vendor is taken to that work's page, which now shows the work as Assigned
 * to this freelancer (status, progress and people panel).
 */
const WorkProposals = ({ title = "Proposals for my works" }) => {
  const user = useSelector((s) => s.auth.user);
  const navigate = useNavigate();
  const { works, loading: worksLoading, error: worksError, reload: reloadWorks, updateWork } = useFreelanceWorks();

  // registered freelancers: gives us each freelancer's mobile number (for the WhatsApp chat)
  const { people } = useFreelancers(true);
  const phoneById = useMemo(() => new Map(people.map((x) => [x.id, x.phone || ""])), [people]);

  const [proposals, setProposals] = useState([]);
  const [propLoading, setPropLoading] = useState(true);
  const [propError, setPropError] = useState("");
  const [workFilter, setWorkFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState("");
  const [assignError, setAssignError] = useState({ id: null, text: "" });

  const loadProposals = useCallback(async () => {
    setPropLoading(true);
    setPropError("");
    try {
      const res = await fetchFreelancerProfiles();
      setProposals(normalizeProposals(res.data));
    } catch (err) {
      setPropError(apiMessage(err, "Could not load the proposals."));
    } finally {
      setPropLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProposals();
  }, [loadProposals]);

  const loading = worksLoading || propLoading;
  const error = propError || worksError;

  const myWorks = useMemo(() => new Map(works.filter((w) => isOwner(w, user)).map((w) => [w.id, w])), [works, user]);

  // proposals for my works only (a freelancer's own proposals are never listed here)
  const mine = useMemo(
    () => proposals.filter((p) => myWorks.has(p.workId) && p.userId !== String(user?.id)),
    [proposals, myWorks, user]
  );

  const workIdsWithProposals = useMemo(() => [...new Set(mine.map((p) => p.workId))], [mine]);
  const visible = workFilter === "all" ? mine : mine.filter((p) => p.workId === workFilter);
  const pages = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const pageItems = visible.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  const assign = async (p, work) => {
    if (!window.confirm(`Assign "${work.title}" to ${p.name}?`)) return;

    setAssignError({ id: null, text: "" });
    setBusyId(p.id);
    const person = { id: p.userId, name: p.name, phone: phoneById.get(p.userId) || "", email: p.email, image: p.image };

    try {
      const res = await assignFreelancerToWork({ freelancer_work_id: work.id, user_id: p.userId });
      const body = res.data?.data ?? res.data ?? {};
      const posted = body.assignment ?? body;

      // 1) what the POST answered (used only if the GET below fails)
      let assignment =
        normalizeAssignment({ ...posted, user_id: posted.user_id ?? p.userId }, person) ||
        normalizeAssignment({ user_id: p.userId }, person);

      // 2) the POST worked -> read the saved assignment back
      try {
        const latest = await fetchAssignmentsForWork(work.id);
        const rows = latest.data?.data ?? latest.data ?? [];
        const list = Array.isArray(rows) ? rows : [];
        const fresh =
          [...list].reverse().find((r) => String(r.user_id) === String(p.userId)) || list[list.length - 1];
        const fromApi = normalizeAssignment(fresh, person);
        if (fromApi) assignment = fromApi;
      } catch {
        /* keep the POST answer; the work page re-reads the list on open */
      }

      // show it at once, then open the work: its status now reads "Assigned"
      updateWork(work.id, (w) => ({
        ...w,
        assignment: { ...assignment, freelancer: person, freelancerId: String(p.userId) },
      }));
      navigate(`/freelance/${work.id}`);
    } catch (err) {
      setAssignError({ id: p.id, text: apiMessage(err) });
      setBusyId("");
    }
  };

  return (
    <section className="mf-card wp-card" id="wp-section">
      <div className="mf-head">
        <h3>
          <FileText size={18} /> {title}
        </h3>
        {mine.length > 0 && <span className="wp-count">{mine.length}</span>}
      </div>

      {workIdsWithProposals.length > 1 && (
        <div className="wp-filter">
          <label htmlFor="wp-work">Show proposals for</label>
          <select id="wp-work" value={workFilter} onChange={(e) => { setWorkFilter(e.target.value); setPage(1); }}>
            <option value="all">All my works ({mine.length})</option>
            {workIdsWithProposals.map((id) => (
              <option key={id} value={id}>
                {myWorks.get(id)?.title} ({mine.filter((p) => p.workId === id).length})
              </option>
            ))}
          </select>
        </div>
      )}

      {loading ? (
        <div className="fl-loading">
          <span className="fl-spinner" /> Loading…
        </div>
      ) : error ? (
        <div className="mf-empty">
          <Inbox size={30} />
          <p>{error}</p>
          <button
            type="button"
            className="fl-btn fl-btn-primary"
            onClick={() => {
              loadProposals();
              reloadWorks();
            }}
          >
            Try again
          </button>
        </div>
      ) : visible.length === 0 ? (
        <div className="mf-empty">
          <Inbox size={30} />
          <p>No proposals yet. When a freelancer applies for one of your works, it shows up here.</p>
        </div>
      ) : (
        <ul className="wp-list">
          {pageItems.map((p) => {
            const work = myWorks.get(p.workId);
            const a = work?.assignment;
            const assignedToThis = !!a && a.freelancerId === p.userId;
            const locked = !!a?.taken; // the freelancer accepted: it can't be changed any more
            const busy = busyId === p.id;
            const phone = phoneById.get(p.userId) || "";
            const waUrl = toWhatsAppUrl(
              phone,
              `Hello ${p.name}, this is ${user?.name || "a vendor"}. I saw your proposal for "${work?.title || `Work #${p.workId}`}" on Thozhaa.`
            );

            return (
              <li key={p.id} className={`wp-item ${assignedToThis ? "is-assigned" : ""}`}>
                <div className="wp-top">
                  <span className="wp-avatar" aria-hidden="true">
                    {p.image ? <img src={p.image} alt="" /> : initials(p.name)}
                  </span>
                  <div className="wp-who">
                    <strong>{p.name}</strong>
                    <span>{p.role}</span>
                  </div>
                  <div className="wp-rate">
                    {p.rate != null && p.rate > 0 ? (
                      <>
                        <strong>{formatINR(p.rate)}</strong>
                        <small>per hour</small>
                      </>
                    ) : (
                      <small>Rate not given</small>
                    )}
                  </div>
                </div>

                <p className="wp-for">
                  Applied for <Link to={`/freelance/${p.workId}`}>{work?.title || `Work #${p.workId}`}</Link>
                  {p.createdAt ? ` · ${day(p.createdAt)}` : ""}
                </p>

                {p.note && <p className="wp-note">{p.note}</p>}

                <div className="wp-meta">
                  {p.language && <span>Languages: {p.language}</span>}
                  {p.email && <a href={`mailto:${p.email}`}>{p.email}</a>}
                  {phone && (
                    <a href={`tel:${phone}`}>
                      <Phone size={12} /> {phone}
                    </a>
                  )}
                </div>

                <div className="wp-foot">
                  <div className="wp-links">
                    {p.portfolio && (
                      <a href={p.portfolio} target="_blank" rel="noopener noreferrer">
                        Portfolio <ExternalLink size={12} />
                      </a>
                    )}
                    {p.linkedin && (
                      <a href={p.linkedin} target="_blank" rel="noopener noreferrer">
                        LinkedIn <ExternalLink size={12} />
                      </a>
                    )}
                    {p.github && (
                      <a href={p.github} target="_blank" rel="noopener noreferrer">
                        GitHub <ExternalLink size={12} />
                      </a>
                    )}
                  </div>

                  <div className="wp-act">
                    {waUrl && (
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="fl-btn fl-btn-outline wp-btn"
                        aria-label={`Chat with ${p.name} on WhatsApp`}
                      >
                        <MessageCircle size={15} /> WhatsApp
                      </a>
                    )}
                    {assignedToThis && (
                      <span className="fl-status fl-status-green">
                        <i aria-hidden="true" /> {a.taken ? "Accepted" : "Assigned"}
                      </span>
                    )}
                    {assignedToThis || locked ? (
                      <Link to={`/freelance/${p.workId}`} className="fl-btn fl-btn-outline wp-btn">
                        View work
                      </Link>
                    ) : (
                      <button
                        type="button"
                        className="fl-btn fl-btn-primary wp-btn"
                        disabled={!!busyId}
                        onClick={() => assign(p, work)}
                      >
                        <UserCheck size={15} />{" "}
                        {busy ? "Assigning…" : a ? "Change to this freelancer" : "Assign this work"}
                      </button>
                    )}
                  </div>
                </div>

                {assignError.id === p.id && (
                  <div className="fl-alert" role="alert">
                    {assignError.text}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {!loading && !error && visible.length > 0 && (
        <Pagination page={current} pages={pages} onChange={setPage} target="wp-section" />
      )}
    </section>
  );
};

export default WorkProposals;