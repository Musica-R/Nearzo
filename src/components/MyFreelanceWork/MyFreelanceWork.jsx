import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import { Briefcase, ChevronRight, PlusCircle, Inbox, BellRing, CheckCircle2, PackageCheck, Wallet, UserCheck, Star } from "lucide-react";
import useFreelanceWorks from "../../hooks/useFreelance";
import { updateAssignmentStatus } from "../../api/freelancerApi";
import { apiMessage, displayStatus, formatINR, isAssignedTo, isOwner } from "../../utils/freelancer";
import { getUserRole } from "../../utils/role";
import WorkLogo from "../Freelance/WorkLogo";
import StatusBadge from "../Freelance/StatusBadge";
import WorkFollowUp from "../Freelance/WorkFollowUp";
import FreelancerPicker from "../Freelance/FreelancerPicker";
import Pagination from "../Freelance/Pagination";
import "../Freelance/Freelance.css";
import "../Freelance/FreelancerExtras.css";
import "./MyFreelanceWork.css";

// Rating of a work (GET /freelancer-works -> rating). null = nobody rated it yet.
const WorkRating = ({ value }) =>
  value === null || value === undefined ? (
    <span className="mf-rating is-none">
      <Star size={13} /> No rating
    </span>
  ) : (
    <span className="mf-rating" role="img" aria-label={`Rated ${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} size={13} fill={n <= Math.round(value) ? "currentColor" : "none"} />
      ))}
      <b>{Number(value).toFixed(1)}</b>
    </span>
  );

const PAGE_SIZE = 3; // works shown on one page

const day = (d) =>
  d ? new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "-";

/**
 * The next thing THIS person can do on a work (one switch of the 4).
 * Flow: taken -> delivered -> paid -> finished
 * Freelancer: taken, then delivered.   Owner: assign, then paid (after delivery), then finished.
 */
const nextAction = (w, tab) => {
  const a = w.assignment;
  if (tab === "posted") {
    if (!a) return { kind: "assign", label: "Assign freelancer" };
    if (!a.taken || !a.delivered) return null; // nothing to do until the work is delivered
    if (!a.paid) return { kind: "flag", field: "paid", label: "Mark paid", Icon: Wallet };
    if (!a.finished) return { kind: "flag", field: "finished", label: "Mark finished", Icon: CheckCircle2 };
    return null;
  }
  if (!a) return null;
  if (!a.taken) return { kind: "flag", field: "taken", label: "Accept work", Icon: UserCheck };
  if (!a.delivered) return { kind: "flag", field: "delivered", label: "Mark delivered", Icon: PackageCheck };
  return null;
};

const nextStep = (w, tab) => {
  const a = w.assignment;
  if (tab === "posted") {
    if (!a) return "Assign a freelancer";
    if (!a.taken) return `Waiting for ${a.freelancer?.name || "the freelancer"} to accept`;
    if (!a.delivered) return "Accepted · freelancer is working";
    if (!a.paid) return "Delivered · mark it paid";
    if (!a.finished) return "Paid · approve and finish";
    return "Completed";
  }
  if (!a) return "";
  if (!a.taken) return "Assigned to you · accept the work";
  if (!a.delivered) return "Accepted · deliver before the deadline";
  if (!a.paid) return "Delivered · send your QR to the owner to get paid";
  if (!a.finished) return "Paid · waiting for the owner to finish";
  return `${formatINR(w.amount)} earned`;
};

// Small progress line on every row: Taken > Delivered > Paid > Finished
const MiniFlow = ({ work }) => {
  const a = work.assignment;
  if (!a) return null;
  const steps = [
    ["Taken", a.taken],
    ["Delivered", a.delivered],
    ["Paid", a.paid],
    ["Finished", a.finished],
  ];
  return (
    <ol className="mf-flow" aria-label="Progress">
      {steps.map(([label, done]) => (
        <li key={label} className={done ? "is-done" : ""}>
          <i aria-hidden="true" />
          {label}
        </li>
      ))}
    </ol>
  );
};

/**
 * tab (optional): "posted" | "assigned". When the profile sidebar chooses the tab,
 * pass it here - the inner tab buttons are hidden and only that list is shown.
 */
const MyFreelanceWork = ({ title = "My Freelance Work", tab: forcedTab }) => {
  const user = useSelector((s) => s.auth.user);
  const { works, loading, error: loadError, reload, updateWork } = useFreelanceWorks();
  const isVendor = getUserRole(user) === "vendor";

  const [ownTab, setTab] = useState(isVendor ? "posted" : "assigned");
  const tab = forcedTab === "posted" && !isVendor ? "assigned" : forcedTab || ownTab;
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState("");
  const [pickerId, setPickerId] = useState(null); // work whose freelancer list is open
  const [error, setError] = useState({ id: null, text: "" });

  const posted = useMemo(() => works.filter((w) => isOwner(w, user)), [works, user]);
  const assigned = useMemo(() => works.filter((w) => isAssignedTo(w, user)), [works, user]);

  const earned = assigned.filter((w) => w.assignment?.finished).reduce((sum, w) => sum + w.amount, 0);
  const active = [...posted, ...assigned].filter((w) => ["assigned", "in_progress"].includes(displayStatus(w))).length;

  const list = tab === "posted" ? posted : assigned;
  const pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const pageItems = list.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  // back to page 1 when the sidebar / tab changes
  useEffect(() => {
    setPage(1);
    setPickerId(null);
  }, [tab]);
  const attn = (w) => !!nextAction(w, tab);
  const attnPosted = posted.filter((w) => !!nextAction(w, "posted")).length;
  const attnAssigned = assigned.filter((w) => !!nextAction(w, "assigned")).length;

  const run = async (w, action) => {
    setError({ id: null, text: "" });
    if (w.assignment?.id == null) {
      setError({ id: w.id, text: "This assignment has no id yet. Please refresh the page." });
      return;
    }
    setBusy(`${w.id}:${action.field}`);
    try {
      await updateAssignmentStatus({ assignment_id: w.assignment.id, field: action.field, value: 1 });
      updateWork(w.id, (cur) => ({ ...cur, assignment: { ...cur.assignment, [action.field]: true } }));
    } catch (err) {
      setError({ id: w.id, text: apiMessage(err) });
    } finally {
      setBusy("");
    }
  };

  return (
    <section className="mf-card" id="mf-work">
      <div className="mf-head">
        <h3>
          <Briefcase size={18} /> {forcedTab ? (tab === "posted" ? "Posted by me" : "Assigned to me") : title}
        </h3>
        {isVendor ? (
          <Link to="/become-vendor" className="mf-post">
            <PlusCircle size={15} /> Post a work
          </Link>
        ) : (
          <Link to="/freelance" className="mf-post">
            Browse works
          </Link>
        )}
      </div>

      <div className="mf-stats" style={!isVendor ? { gridTemplateColumns: "repeat(3, 1fr)" } : undefined}>
        {isVendor && (
          <div>
            <strong>{posted.length}</strong>
            <span>Posted</span>
          </div>
        )}
        <div>
          <strong>{assigned.length}</strong>
          <span>Assigned to me</span>
        </div>
        <div>
          <strong>{active}</strong>
          <span>In progress</span>
        </div>
        {/* <div>
          <strong>{formatINR(earned)}</strong>
          <span>Earned</span>
        </div> */}
      </div>

      {isVendor && !forcedTab && (
        <div className="mf-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "posted"}
            className={tab === "posted" ? "is-active" : ""}
            onClick={() => setTab("posted")}
          >
            Posted by me <b>{posted.length}</b>
            {attnPosted > 0 && <em className="mf-dot" title="Needs your action">{attnPosted}</em>}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "assigned"}
            className={tab === "assigned" ? "is-active" : ""}
            onClick={() => setTab("assigned")}
          >
            Assigned to me <b>{assigned.length}</b>
            {attnAssigned > 0 && <em className="mf-dot" title="Needs your action">{attnAssigned}</em>}
          </button>
        </div>
      )}

      {loading ? (
        <div className="fl-loading">
          <span className="fl-spinner" /> Loading…
        </div>
      ) : loadError ? (
        <div className="mf-empty">
          <Inbox size={30} />
          <p>{loadError}</p>
          <button type="button" className="fl-btn fl-btn-primary" onClick={() => reload()}>
            Try again
          </button>
        </div>
      ) : list.length === 0 ? (
        <div className="mf-empty">
          <Inbox size={30} />
          <p>
            {tab === "posted"
              ? "You haven't posted any work yet."
              : "No work has been assigned to you yet."}
          </p>
          <Link to={tab === "posted" ? "/become-vendor" : "/freelance"} className="fl-btn fl-btn-primary">
            {tab === "posted" ? "Post a work" : "Browse works"}
          </Link>
        </div>
      ) : (
        <ul className="mf-list">
          {pageItems.map((w) => {
            const action = nextAction(w, tab);
            const needs = attn(w);
            const other = tab === "posted" ? w.assignment?.freelancer?.name : null;
            return (
              <li key={w.id} className={`mf-item ${needs ? "is-attn" : ""}`}>
                <Link to={`/freelance/${w.id}`} className="mf-main">
                  <WorkLogo work={w} size={46} />
                  <div className="mf-info">
                    <div className="mf-title-row">
                      <strong>{w.title}</strong>
                      <StatusBadge work={w} />
                    </div>
                    <span className="mf-meta">
                      {tab === "posted"
                        ? other
                          ? `Assigned to ${other}`
                          : "Not assigned yet"
                        : `Owner: ${w.ownerName || w.company || "Work owner"}`}
                      {" · "}
                      {day(w.createdAt)}
                    </span>
                    <WorkRating value={w.rating} />
                    <span className="mf-next">
                      {needs && <BellRing size={12} />} {nextStep(w, tab)}
                    </span>
                  </div>
                  <div className="mf-amount">
                    <strong>{formatINR(w.amount)}</strong>
                    <small className={`mf-pay mf-pay-${w.assignment?.paid ? "released" : "unpaid"}`}>
                      {w.assignment?.paid ? "Paid" : "Not paid yet"}
                    </small>
                    <ChevronRight size={16} />
                  </div>
                </Link>

                <MiniFlow work={w} />

                {action && (
                  <div className="mf-actions">
                    {action.kind === "assign" ? (
                      <Link to={`/freelance/${w.id}`} className="fl-btn fl-btn-primary mf-btn">
                        <UserCheck size={15} /> {action.label}
                      </Link>
                    ) : (
                      <button
                        type="button"
                        className="fl-btn fl-btn-primary mf-btn"
                        disabled={busy === `${w.id}:${action.field}`}
                        onClick={() => run(w, action)}
                      >
                        <action.Icon size={15} /> {busy === `${w.id}:${action.field}` ? "Saving…" : action.label}
                      </button>
                    )}
                  </div>
                )}
                {isOwner(w, user) && !w.assignment?.paid && (
                  <div style={{ width: "100%", marginTop: 10 }}>
                    <button
                      type="button"
                      className="fl-btn fl-btn-outline"
                      aria-expanded={pickerId === w.id}
                      onClick={() => setPickerId(pickerId === w.id ? null : w.id)}
                    >
                      {pickerId === w.id ? "Hide freelancers" : w.assignment ? "Change freelancer" : "Assign freelancer"}
                    </button>
                    {pickerId === w.id && (
                      <FreelancerPicker
                        work={w}
                        onAssigned={(assignment) => {
                          updateWork(w.id, (old) => ({ ...old, assignment }));
                          reload({ silent: true });
                        }}
                      />
                    )}
                  </div>
                )}
                <WorkFollowUp work={w} user={user} onChange={updateWork} />


                {error.id === w.id && (
                  <div className="fl-alert" role="alert">
                    {error.text}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {!loading && !loadError && list.length > 0 && (
        <Pagination page={current} pages={pages} onChange={setPage} target="mf-work" />
      )}
    </section>
  );
};

export default MyFreelanceWork;