import { useState } from "react";
import { Check, Clock, Handshake } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa6";
import { updateAssignmentStatus } from "../../api/freelancerApi";
import { toWhatsAppUrl } from "../../utils/booking";
import { FLAG_ROWS, apiMessage, isAssignedTo, isOwner } from "../../utils/freelancer";
import WorkFollowUp from "./WorkFollowUp";
import PayQrModal from "./PayQrModal";
import "./Freelance.css";
import "./FreelancerExtras.css";
import "./FreelanceFlow.css";

/**
 * Progress of an assigned work, split by person.
 *
 *   FREELANCER sees and presses :  Accept work  ->  Mark as delivered
 *   OWNER      sees and presses :  Mark as paid (only after delivery) ->  Approve & finish
 *
 * The other person's steps are only shown as a read-only status line,
 * never as a button. The owner of a work can never accept it (isAssignedTo
 * is false for the owner), so "Accept work" is only ever shown to the
 * freelancer the owner assigned.
 *
 * When the owner presses "Mark as paid" a popup opens first: ask the freelancer for the payment
 * QR code on WhatsApp, pay, then confirm. Only the confirm button saves "paid".
 *
 * Every press calls POST /freelancer-update-assignment-status.
 * onChange(workId, patchFn) lets the parent update its list on screen.
 */

// flags that depend on a flag: undo of a flag is blocked once one of these is done
// order of the flow: taken -> delivered -> paid -> finished
const DEPENDENTS = {
  taken: ["delivered", "paid", "finished"],
  delivered: ["paid", "finished"],
  paid: ["finished"],
};

const AssignmentChecklist = ({ work, user, onChange }) => {
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [payOpen, setPayOpen] = useState(false);
  const a = work.assignment;
  if (!a) return null;

  const owner = isOwner(work, user);
  const freelancer = isAssignedTo(work, user);
  const role = owner ? "owner" : freelancer ? "freelancer" : null;

  const flip = async (row) => {
    const next = a[row.field] ? 0 : 1;
    setError("");
    if (a.id == null) {
      setError("This assignment has no id yet. Please refresh the page and try again.");
      return false;
    }
    setBusy(row.field);
    try {
      await updateAssignmentStatus({ assignment_id: a.id, field: row.field, value: next });
      onChange?.(work.id, (w) => ({
        ...w,
        assignment: { ...w.assignment, [row.field]: next === 1 },
      }));
      return true;
    } catch (err) {
      setError(apiMessage(err));
      return false;
    } finally {
      setBusy("");
    }
  };

  const paidRow = FLAG_ROWS.find((r) => r.field === "paid");

  const closePay = () => {
    setPayOpen(false);
    setError("");
  };

  // the owner confirmed in the popup: save "paid", then close it
  const confirmPaid = async () => {
    const ok = await flip(paidRow);
    if (ok) setPayOpen(false);
  };

  // "Mark as paid" opens the QR popup first; every other button (and undo) saves straight away
  const pressRow = (row, done) => {
    if (row.field === "paid" && !done && role === "owner") {
      setError("");
      setPayOpen(true);
      return;
    }
    flip(row);
  };

  const chatHref = freelancer
    ? toWhatsAppUrl(work.whatsapp, `Hello, this is ${user.name} about "${work.title}" on Thozhaa.`)
    : owner
    ? toWhatsAppUrl(a.freelancer?.phone, `Hello ${a.freelancer?.name}, this is about "${work.title}" on Thozhaa.`)
    : null;

  const myRows = FLAG_ROWS.filter((r) => r.by === role);
  const otherRows = FLAG_ROWS.filter((r) => r.by !== role);
  const otherName = role === "owner" ? a.freelancer?.name || "The freelancer" : "The owner";

  // Freelancer has been assigned but has not accepted yet: one clear call to action.
  const needsAccept = freelancer && !a.taken;

  return (
    <div>
      {needsAccept && (
        <div className="fl-accept-box">
          <span className="fl-accept-icon">
            <Handshake size={20} />
          </span>
          <div>
            <strong>This work is assigned to you</strong>
            <p>Accept it to start, deliver the work, and send your payment QR to the owner on WhatsApp. The owner pays after delivery.</p>
          </div>
          <button
            type="button"
            className="fl-btn fl-btn-primary"
            disabled={busy === "taken"}
            onClick={() => flip(FLAG_ROWS[0])}
          >
            {busy === "taken" ? "Accepting…" : "Accept work"}
          </button>
        </div>
      )}

      {role && (
        <>
          <p className="fl-role-note">
            {role === "freelancer"
              ? "Your steps: accept the work, then deliver it. The owner pays after delivery."
              : "Your steps: wait for the delivery, then mark it paid and finish the work."}
          </p>

          <ul className="fl-check-list">
            {myRows.map((row) => {
              if (needsAccept && row.field === "taken") return null; // shown in the box above
              const done = !!a[row.field];
              const blocked = !done && row.needs && !a[row.needs];
              const needsLabel = row.needs ? FLAG_ROWS.find((r) => r.field === row.needs)?.doneLabel : "";
              const locked = done && (DEPENDENTS[row.field] || []).some((f) => a[f]);
              return (
                <li key={row.field} className={`fl-check-row ${done ? "is-done" : ""}`}>
                  <span className="fl-check-dot">{done && <Check size={13} strokeWidth={3} />}</span>
                  <span className="fl-check-text">
                    <strong>{done ? row.doneLabel : row.label}</strong>
                    <small>{blocked ? `Waiting for "${needsLabel}"` : row.hint}</small>
                  </span>
                  {locked ? (
                    <small style={{ color: "#667085" }}>Done</small>
                  ) : (
                    <button
                      type="button"
                      className={`fl-btn ${done ? "fl-btn-outline" : "fl-btn-primary"}`}
                      disabled={busy === row.field || blocked}
                      onClick={() => pressRow(row, done)}
                    >
                      {busy === row.field ? "Saving…" : done ? "Undo" : row.action}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>

          {/* the other person's steps: status only, no buttons */}
          <ul className="fl-check-list fl-check-other">
            {otherRows.map((row) => {
              const done = !!a[row.field];
              return (
                <li key={row.field} className={`fl-check-row ${done ? "is-done" : ""}`}>
                  <span className="fl-check-dot">
                    {done ? <Check size={13} strokeWidth={3} /> : <Clock size={12} />}
                  </span>
                  <span className="fl-check-text">
                    <strong>{done ? row.doneLabel : row.label}</strong>
                    <small>{done ? "Done" : `${otherName} will do this`}</small>
                  </span>
                </li>
              );
            })}
          </ul>
        </>
      )}

      <WorkFollowUp work={work} user={user} onChange={onChange} />

      {chatHref && (
        <a
          className="fl-btn fl-btn-wa fl-btn-block"
          style={{ marginTop: 12 }}
          href={chatHref}
          target="_blank"
          rel="noopener noreferrer"
        >
          <FaWhatsapp size={18} /> {freelancer ? "Chat with the owner" : `Chat with ${a.freelancer?.name || "freelancer"}`}
        </a>
      )}

      {error && !payOpen && (
        <div className="fl-alert" role="alert" style={{ marginTop: 12 }}>
          {error}
        </div>
      )}

      <PayQrModal
        open={payOpen}
        work={work}
        freelancer={a.freelancer}
        busy={busy === "paid"}
        error={error}
        onClose={closePay}
        onConfirm={confirmPaid}
      />
    </div>
  );
};

export default AssignmentChecklist;