import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { useSelector } from "react-redux";
import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  Hourglass,
  LogIn,
  PackageCheck,
  SearchX,
  Wallet,
  XCircle,
  HandHeart,
  Undo2,
} from "lucide-react";
import { FaWhatsapp } from "react-icons/fa6";
import useFreelanceWorks from "../../hooks/useFreelance";
import {
  PAYMENT,
  PLATFORM_FEE_PERCENT,
  approveWork,
  cancelWork,
  categoryLabel,
  deliverWork,
  formatINR,
  isFreelancer,
  isOwner,
  markPaid,
  payoutFor,
  takeWork,
  withdrawWork,
} from "../../utils/freelanceStore";
import { buildNotice, chatLink } from "../../utils/freelanceWhatsApp";
import { categoryThumbs, onImgError } from "../../assets/freelance";
import { toIndianNumber } from "../../utils/booking";
import WorkLogo from "../../components/Freelance/WorkLogo";
import StatusBadge from "../../components/Freelance/StatusBadge";
import FlowTracker from "../../components/Freelance/FlowTracker";
import NotifyModal from "../../components/Freelance/NotifyModal";
import "../../components/Freelance/Freelance.css";

const fullDate = (iso) =>
  new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

const stamp = (iso) =>
  new Date(iso).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });

const initials = (n = "") =>
  n.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();

const Person = ({ label, person, reveal }) => (
  <div className="fl-person">
    <span className="fl-avatar">
      {person.image ? <img src={person.image} alt="" /> : initials(person.name)}
    </span>
    <div>
      <small>{label}</small>
      <strong>{person.name}</strong>
      {reveal ? (
        <span>+91 {toIndianNumber(person.phone)?.slice(2) || person.phone}</span>
      ) : (
        <span className="fl-locked">Number shared once the work is taken</span>
      )}
    </div>
  </div>
);

const WorkDetail = () => {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const works = useFreelanceWorks();
  const user = useSelector((s) => s.auth.user);

  const work = works.find((w) => String(w.id) === String(id));

  const [notice, setNotice] = useState(null);
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState(null); // "cancel" | "withdraw" | null
  const [reason, setReason] = useState("");

  // Right after posting, show the "work is live" popup once.
  useEffect(() => {
    if (location.state?.justPosted && work) {
      setNotice(buildNotice("posted", work));
      navigate(location.pathname, { replace: true, state: null });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state, work?.id]);

  if (!work) {
    return (
      <div className="fl-page">
        <div className="fl-container fl-page-title">
          <div className="fl-empty">
            <SearchX size={36} />
            <h3>Work not found</h3>
            <p>It may have been removed.</p>
            <Link to="/freelance" className="fl-btn fl-btn-primary" style={{ marginTop: 14 }}>
              Browse works
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const owner = isOwner(work, user);
  const freelancer = isFreelancer(work, user);
  const involved = owner || freelancer;
  const delivered = !!work.deliveredAt;
  const live = work.status === "in_progress";
  const { fee, payout } = payoutFor(work.budget);

  // Run a store action, then show the WhatsApp popup for that step.
  const run = (fn, event) => {
    setError("");
    try {
      const updated = fn();
      setConfirming(null);
      setReason("");
      setNotice(buildNotice(event, updated));
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.");
    }
  };

  const otherPerson = owner ? work.freelancer : work.owner;
  const chatHref = involved && otherPerson ? chatLink(otherPerson, work, user.name) : null;

  /* ---------- action panel content ---------- */
  let panel;

  if (!user) {
    panel = (
      <>
        <h3 className="fl-action-title">Want this work?</h3>
        <p className="fl-action-note">Log in to take it. The owner is told on WhatsApp right away.</p>
        <Link
          to="/login"
          state={{ redirectTo: `/freelance/${work.id}` }}
          className="fl-btn fl-btn-primary fl-btn-block"
        >
          <LogIn size={17} /> Log in to take this work
        </Link>
      </>
    );
  } else if (work.status === "cancelled") {
    panel = (
      <>
        <h3 className="fl-action-title">
          <XCircle size={19} color="#c2362f" /> Work cancelled
        </h3>
        <p className="fl-action-note">
          {work.cancelReason ? `Reason: ${work.cancelReason}` : "The owner cancelled this work."}
          {work.payment === "refund" && " A refund has been requested from Thozhaa."}
        </p>
        {owner && work.payment === "refund" && (
          <button
            type="button"
            className="fl-btn fl-btn-wa fl-btn-block"
            onClick={() => setNotice(buildNotice("cancelled", work))}
          >
            <FaWhatsapp size={18} /> Open refund message
          </button>
        )}
      </>
    );
  } else if (work.status === "finished") {
    panel = (
      <>
        <h3 className="fl-action-title">
          <CheckCircle2 size={19} color="#17794a" /> Work finished
        </h3>
        <p className="fl-action-note">
          {owner
            ? "You approved this work. Thozhaa releases the amount to the student."
            : freelancer
            ? `Well done! ${formatINR(payout)} is released to you by Thozhaa.`
            : "This work has been completed."}
        </p>
        {owner && (
          <button
            type="button"
            className="fl-btn fl-btn-wa fl-btn-block"
            onClick={() => setNotice(buildNotice("finished", work))}
          >
            <FaWhatsapp size={18} /> Open release message
          </button>
        )}
      </>
    );
  } else if (work.status === "open") {
    if (owner) {
      panel = (
        <>
          <h3 className="fl-action-title">
            <Hourglass size={19} color="#ff6b35" /> Waiting for a student
          </h3>
          <p className="fl-action-note">
            Your work is live. You will know who took it as soon as someone does.
          </p>
          <div className="fl-action-stack">
            <button type="button" className="fl-btn fl-btn-danger" onClick={() => setConfirming("cancel")}>
              <XCircle size={16} /> Cancel work
            </button>
          </div>
        </>
      );
    } else {
      panel = (
        <>
          <h3 className="fl-action-title">
            <HandHeart size={19} color="#ff6b35" /> Take this work
          </h3>
          <p className="fl-action-note">
            Deliver by {fullDate(work.deadline)} and earn <strong>{formatINR(payout)}</strong>
            {fee > 0 && ` (after ${PLATFORM_FEE_PERCENT}% platform fee)`}. The owner is told on WhatsApp.
          </p>
          <button
            type="button"
            className="fl-btn fl-btn-primary fl-btn-block"
            onClick={() => run(() => takeWork(work.id, user), "taken")}
          >
            <HandHeart size={17} /> Take this work
          </button>
        </>
      );
    }
  } else if (owner) {
    // in progress, viewed by the owner
    panel = (
      <>
        <h3 className="fl-action-title">
          {delivered ? <PackageCheck size={19} color="#6a35c8" /> : <Hourglass size={19} color="#ff6b35" />}
          {delivered ? "Work delivered" : "In progress"}
        </h3>
        <p className="fl-action-note">
          {delivered
            ? "Review the files on WhatsApp. If you are happy, approve to finish."
            : `${work.freelancer.name} is working on it.`}
          {work.payment === "unpaid" && " Pay the amount to Thozhaa so it can be held safely."}
        </p>
        <div className="fl-action-stack">
          {work.payment === "unpaid" && (
            <button
              type="button"
              className="fl-btn fl-btn-primary"
              onClick={() => run(() => markPaid(work.id, user), "paid")}
            >
              <Wallet size={17} /> I have paid {formatINR(work.budget)}
            </button>
          )}
          {delivered && (
            <button
              type="button"
              className="fl-btn fl-btn-primary"
              disabled={work.payment === "unpaid"}
              title={work.payment === "unpaid" ? "Pay the amount first" : undefined}
              onClick={() => run(() => approveWork(work.id, user), "finished")}
            >
              <CheckCircle2 size={17} /> Approve &amp; finish
            </button>
          )}
          {delivered && work.payment === "unpaid" && (
            <small style={{ color: "#667085" }}>Mark your payment first to approve.</small>
          )}
          {chatHref && (
            <a className="fl-btn fl-btn-wa" href={chatHref} target="_blank" rel="noopener noreferrer">
              <FaWhatsapp size={18} /> Chat with {work.freelancer.name}
            </a>
          )}
          <button type="button" className="fl-btn fl-btn-danger" onClick={() => setConfirming("cancel")}>
            <XCircle size={16} /> Cancel work
          </button>
        </div>
      </>
    );
  } else if (freelancer) {
    panel = (
      <>
        <h3 className="fl-action-title">
          {delivered ? <Hourglass size={19} color="#6a35c8" /> : <Hourglass size={19} color="#ff6b35" />}
          {delivered ? "Waiting for approval" : "You are on this work"}
        </h3>
        <p className="fl-action-note">
          {delivered
            ? `${work.owner.name} will review your delivery and approve it.`
            : `Deliver by ${fullDate(work.deadline)}. Send updates to ${work.owner.name} on WhatsApp.`}
          {work.payment === "unpaid" && !delivered && " The owner has not paid yet."}
        </p>
        <div className="fl-action-stack">
          {!delivered && (
            <button
              type="button"
              className="fl-btn fl-btn-primary"
              onClick={() => run(() => deliverWork(work.id, user), "delivered")}
            >
              <PackageCheck size={17} /> Mark as delivered
            </button>
          )}
          {chatHref && (
            <a className="fl-btn fl-btn-wa" href={chatHref} target="_blank" rel="noopener noreferrer">
              <FaWhatsapp size={18} /> Chat with {work.owner.name}
            </a>
          )}
          {!delivered && (
            <button type="button" className="fl-btn fl-btn-danger" onClick={() => setConfirming("withdraw")}>
              <Undo2 size={16} /> Withdraw from work
            </button>
          )}
        </div>
      </>
    );
  } else {
    panel = (
      <>
        <h3 className="fl-action-title">Already taken</h3>
        <p className="fl-action-note">A student is working on this one. Browse other open works.</p>
        <Link to="/freelance" className="fl-btn fl-btn-outline fl-btn-block">
          Browse works
        </Link>
      </>
    );
  }

  return (
    <div className="fl-page">
      <div className="fl-container fl-page-title">
        <Link to="/freelance" className="fl-back">
          <ArrowLeft size={16} /> Back to works
        </Link>
      </div>

      <div className="fl-container fl-detail">
        {/* ---------- Left: the work ---------- */}
        <div className="fl-stack">
          <section className="fl-panel fl-detail-top">
            <div className="fl-detail-banner">
              <img src={categoryThumbs[work.category] || categoryThumbs.other} alt="" onError={onImgError} />
              <WorkLogo work={work} size={64} />
            </div>
            <div className="fl-detail-head">
              <div className="fl-detail-brand">
                <span>{work.brand || work.owner.name}</span>
                <span>·</span>
                <span>{categoryLabel(work.category)}</span>
                <StatusBadge work={work} />
              </div>
              <h1>{work.title}</h1>
              <div className="fl-facts">
                <div className="fl-fact is-amount">
                  <small>Amount</small>
                  <strong>{formatINR(work.budget)}</strong>
                </div>
                <div className="fl-fact">
                  <small>Deadline</small>
                  <strong>
                    <CalendarClock size={14} style={{ verticalAlign: "-2px" }} /> {fullDate(work.deadline)}
                  </strong>
                </div>
                <div className="fl-fact">
                  <small>Posted</small>
                  <strong>{fullDate(work.createdAt)}</strong>
                </div>
              </div>
            </div>
          </section>

          <section className="fl-panel">
            <h3>About this work</h3>
            <p className="fl-desc">{work.description}</p>
          </section>

          <section className="fl-panel">
            <h3>Work progress</h3>
            <FlowTracker work={work} />
          </section>

          <section className="fl-panel">
            <h3>Activity</h3>
            <ul className="fl-log">
              {[...work.events].reverse().map((ev, i) => (
                <li key={`${ev.at}-${i}`}>
                  {ev.text}
                  <time dateTime={ev.at}>{stamp(ev.at)}</time>
                </li>
              ))}
            </ul>
          </section>
        </div>

        {/* ---------- Right: actions ---------- */}
        <aside className="fl-sticky">
          <section className="fl-panel">
            {panel}

            {confirming && (
              <div className="fl-confirm">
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
                        ? run(() => cancelWork(work.id, user, reason), "cancelled")
                        : run(() => withdrawWork(work.id, user), "withdrawn")
                    }
                  >
                    {confirming === "cancel" ? "Yes, cancel" : "Yes, leave"}
                  </button>
                  <button type="button" className="fl-btn fl-btn-outline" onClick={() => setConfirming(null)}>
                    Keep it
                  </button>
                </div>
              </div>
            )}

            {error && <div className="fl-alert" role="alert">{error}</div>}
          </section>

          <section className="fl-panel">
            <h3>People</h3>
            <Person label="Work owner" person={work.owner} reveal={involved} />
            {work.freelancer ? (
              <Person label="Taken by" person={work.freelancer} reveal={involved} />
            ) : (
              <div className="fl-person">
                <span className="fl-avatar" style={{ background: "#e4e8f0", color: "#667085" }}>?</span>
                <div>
                  <small>Taken by</small>
                  <strong>Nobody yet</strong>
                </div>
              </div>
            )}
          </section>

          <section className="fl-panel">
            <h3>Amount</h3>
            <div className="fl-pay-row">
              <span>Work amount</span>
              <strong>{formatINR(work.budget)}</strong>
            </div>
            {fee > 0 && (
              <div className="fl-pay-row">
                <span>Platform fee ({PLATFORM_FEE_PERCENT}%)</span>
                <strong>− {formatINR(fee)}</strong>
              </div>
            )}
            <div className="fl-pay-row">
              <span>Student earns</span>
              <strong>{formatINR(payout)}</strong>
            </div>
            <div className="fl-pay-state">{PAYMENT[work.payment]}</div>
          </section>
        </aside>
      </div>

      <NotifyModal notice={notice} onClose={() => setNotice(null)} />
    </div>
  );
};

export default WorkDetail;
