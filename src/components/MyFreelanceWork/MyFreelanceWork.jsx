import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import {
  Briefcase,
  ChevronRight,
  PlusCircle,
  Inbox,
  Wallet,
  CheckCircle2,
  PackageCheck,
  XCircle,
  Undo2,
  BellRing,
} from "lucide-react";
import { FaWhatsapp } from "react-icons/fa6";
import useFreelanceWorks from "../../hooks/useFreelance";
import {
  PAYMENT,
  approveWork,
  cancelWork,
  deliverWork,
  displayStatus,
  formatINR,
  markPaid,
  payoutFor,
  withdrawWork,
  worksPostedBy,
  worksTakenBy,
} from "../../utils/freelanceStore";
import { buildNotice, chatLink } from "../../utils/freelanceWhatsApp";
import WorkLogo from "../Freelance/WorkLogo";
import StatusBadge from "../Freelance/StatusBadge";
import NotifyModal from "../Freelance/NotifyModal";
import "../Freelance/Freelance.css";
import "./MyFreelanceWork.css";

const day = (iso) =>
  new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

// A short "what should I do next" line for each row.
const nextStep = (work, role) => {
  const s = displayStatus(work);
  if (role === "posted") {
    if (s === "open") return "Waiting for a student to take it";
    if (s === "in_progress") return work.payment === "unpaid" ? "Pay Thozhaa to start safely" : "Student is working";
    if (s === "delivered") return work.payment === "unpaid" ? "Mark payment, then approve" : "Review and approve";
    if (s === "finished") return "Completed";
    return "Cancelled";
  }
  if (s === "in_progress") return work.payment === "unpaid" ? "Working · owner has not paid yet" : "Payment held · deliver before the deadline";
  if (s === "delivered") return "Waiting for owner approval";
  if (s === "finished") return `${formatINR(payoutFor(work.budget).payout)} earned`;
  return "Cancelled by owner";
};

const needsAttention = (work, role) => {
  const s = displayStatus(work);
  if (role === "posted") return s === "delivered" || (s === "in_progress" && work.payment === "unpaid");
  return s === "in_progress";
};

// Small 4-dot progress line shown on every row: Taken > Paid > Delivered > Finished
const MiniFlow = ({ work }) => {
  const taken = !!work.freelancer || work.status === "finished";
  const paid = work.payment === "held" || work.payment === "released";
  const delivered = !!work.deliveredAt || work.status === "finished";
  const finished = work.status === "finished";
  const steps = [
    ["Taken", taken],
    ["Paid", paid],
    ["Delivered", delivered],
    ["Finished", finished],
  ];
  if (work.status === "cancelled") return null;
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

const MyFreelanceWork = ({ title = "My Freelance Work" }) => {
  const user = useSelector((s) => s.auth.user);
  const works = useFreelanceWorks();
  const [tab, setTab] = useState("posted");
  const [notice, setNotice] = useState(null);
  const [error, setError] = useState({ id: null, text: "" });
  const [confirm, setConfirm] = useState(null); // { id, kind: "cancel" | "withdraw" }
  const [reason, setReason] = useState("");

  const posted = useMemo(() => worksPostedBy(works, user), [works, user]);
  const taken = useMemo(() => worksTakenBy(works, user), [works, user]);

  const earned = taken
    .filter((w) => w.status === "finished")
    .reduce((sum, w) => sum + payoutFor(w.budget).payout, 0);
  const active = [...posted, ...taken].filter((w) => w.status === "in_progress").length;
  const attnPosted = posted.filter((w) => needsAttention(w, "posted")).length;
  const attnTaken = taken.filter((w) => needsAttention(w, "taken")).length;

  const list = tab === "posted" ? posted : taken;
  const sorted = [...list].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  // Run a store action from the profile, then show the WhatsApp popup for that step.
  const run = (work, fn, event) => {
    setError({ id: null, text: "" });
    try {
      const updated = fn();
      setConfirm(null);
      setReason("");
      setNotice(buildNotice(event, updated));
    } catch (err) {
      setError({ id: work.id, text: err.message || "Something went wrong. Please try again." });
    }
  };

  const renderActions = (w) => {
    const s = displayStatus(w);
    const closed = s === "finished" || s === "cancelled";
    const delivered = !!w.deliveredAt;
    const other = tab === "posted" ? w.freelancer : w.owner;
    const chatHref = other && !closed ? chatLink(other, w, user.name) : null;

    /* ---------- Poster: verify payment + finish ---------- */
    if (tab === "posted") {
      if (s === "open" || s === "in_progress" || s === "delivered") {
        return (
          <>
            {w.status === "in_progress" && w.payment === "unpaid" && (
              <button type="button" className="fl-btn fl-btn-primary mf-btn"
                onClick={() => run(w, () => markPaid(w.id, user), "paid")}>
                <Wallet size={15} /> I have paid {formatINR(w.budget)}
              </button>
            )}
            {delivered && (
              <button type="button" className="fl-btn fl-btn-primary mf-btn"
                disabled={w.payment === "unpaid"}
                title={w.payment === "unpaid" ? "Mark the payment first" : undefined}
                onClick={() => run(w, () => approveWork(w.id, user), "finished")}>
                <CheckCircle2 size={15} /> Approve &amp; finish
              </button>
            )}
            {chatHref && (
              <a className="fl-btn fl-btn-wa mf-btn" href={chatHref} target="_blank" rel="noopener noreferrer">
                <FaWhatsapp size={15} /> Chat
              </a>
            )}
            <button type="button" className="fl-btn fl-btn-danger mf-btn"
              onClick={() => setConfirm({ id: w.id, kind: "cancel" })}>
              <XCircle size={15} /> Cancel
            </button>
          </>
        );
      }
    }

    /* ---------- Taker: deliver / withdraw ---------- */
    if (tab === "taken" && s === "in_progress") {
      return (
        <>
          <button type="button" className="fl-btn fl-btn-primary mf-btn"
            onClick={() => run(w, () => deliverWork(w.id, user), "delivered")}>
            <PackageCheck size={15} /> Mark as delivered
          </button>
          {chatHref && (
            <a className="fl-btn fl-btn-wa mf-btn" href={chatHref} target="_blank" rel="noopener noreferrer">
              <FaWhatsapp size={15} /> Chat
            </a>
          )}
          <button type="button" className="fl-btn fl-btn-danger mf-btn"
            onClick={() => setConfirm({ id: w.id, kind: "withdraw" })}>
            <Undo2 size={15} /> Withdraw
          </button>
        </>
      );
    }

    if (tab === "taken" && s === "delivered" && chatHref) {
      return (
        <a className="fl-btn fl-btn-wa mf-btn" href={chatHref} target="_blank" rel="noopener noreferrer">
          <FaWhatsapp size={15} /> Chat with {w.owner.name}
        </a>
      );
    }

    // closed rows: re-open the WhatsApp message (release / refund)
    if (tab === "posted" && (s === "finished" || (s === "cancelled" && w.payment === "refund"))) {
      return (
        <button type="button" className="fl-btn fl-btn-outline mf-btn"
          onClick={() => setNotice(buildNotice(s === "finished" ? "finished" : "cancelled", w))}>
          <FaWhatsapp size={15} /> {s === "finished" ? "Release message" : "Refund message"}
        </button>
      );
    }
    return null;
  };

  return (
    <section className="mf-card">
      <div className="mf-head">
        <h3>
          <Briefcase size={18} /> {title}
        </h3>
        <Link to="/freelance/post" className="mf-post">
          <PlusCircle size={15} /> Post a work
        </Link>
      </div>

      <div className="mf-stats">
        <div>
          <strong>{posted.length}</strong>
          <span>Posted</span>
        </div>
        <div>
          <strong>{taken.length}</strong>
          <span>Taken</span>
        </div>
        <div>
          <strong>{active}</strong>
          <span>In progress</span>
        </div>
        <div>
          <strong>{formatINR(earned)}</strong>
          <span>Earned</span>
        </div>
      </div>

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
          aria-selected={tab === "taken"}
          className={tab === "taken" ? "is-active" : ""}
          onClick={() => setTab("taken")}
        >
          Taken by me <b>{taken.length}</b>
          {attnTaken > 0 && <em className="mf-dot" title="Needs your action">{attnTaken}</em>}
        </button>
      </div>

      {sorted.length === 0 ? (
        <div className="mf-empty">
          <Inbox size={30} />
          <p>
            {tab === "posted"
              ? "You haven't posted any work yet."
              : "You haven't taken any work yet."}
          </p>
          <Link
            to={tab === "posted" ? "/freelance/post" : "/freelance"}
            className="fl-btn fl-btn-primary"
          >
            {tab === "posted" ? "Post a work" : "Browse works"}
          </Link>
        </div>
      ) : (
        <ul className="mf-list">
          {sorted.map((w) => {
            const actions = renderActions(w);
            const confirming = confirm?.id === w.id ? confirm.kind : null;
            const attn = needsAttention(w, tab);
            return (
              <li key={w.id} className={`mf-item ${attn ? "is-attn" : ""}`}>
                <Link to={`/freelance/${w.id}`} className="mf-main">
                  <WorkLogo work={w} size={46} />
                  <div className="mf-info">
                    <div className="mf-title-row">
                      <strong>{w.title}</strong>
                      <StatusBadge work={w} />
                    </div>
                    <span className="mf-meta">
                      {tab === "posted"
                        ? w.freelancer
                          ? `Taken by ${w.freelancer.name}`
                          : "Not taken yet"
                        : `Owner: ${w.owner.name}`}
                      {" · "}
                      {day(w.createdAt)}
                    </span>
                    <span className="mf-next">
                      {attn && <BellRing size={12} />} {nextStep(w, tab)}
                    </span>
                  </div>
                  <div className="mf-amount">
                    <strong>{formatINR(w.budget)}</strong>
                    <small className={`mf-pay mf-pay-${w.payment}`}>{PAYMENT[w.payment]}</small>
                    <ChevronRight size={16} />
                  </div>
                </Link>

                <MiniFlow work={w} />

                {actions && !confirming && <div className="mf-actions">{actions}</div>}

                {confirming && (
                  <div className="fl-confirm mf-confirm">
                    <p>
                      {confirming === "cancel"
                        ? "Cancel this work? The other person will be told on WhatsApp."
                        : "Leave this work? It becomes open for other students."}
                    </p>
                    {confirming === "cancel" && (
                      <textarea
                        placeholder="Reason (optional)"
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                      />
                    )}
                    <div className="fl-confirm-row">
                      <button
                        type="button"
                        className="fl-btn fl-btn-danger"
                        onClick={() =>
                          confirming === "cancel"
                            ? run(w, () => cancelWork(w.id, user, reason), "cancelled")
                            : run(w, () => withdrawWork(w.id, user), "withdrawn")
                        }
                      >
                        {confirming === "cancel" ? "Yes, cancel" : "Yes, leave"}
                      </button>
                      <button type="button" className="fl-btn fl-btn-outline" onClick={() => setConfirm(null)}>
                        Keep it
                      </button>
                    </div>
                  </div>
                )}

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

      <NotifyModal notice={notice} onClose={() => setNotice(null)} />
    </section>
  );
};

export default MyFreelanceWork;
