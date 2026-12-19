import { useEffect, useState } from "react";
import { Check, Clock, LifeBuoy, Send, Star, Ticket, X } from "lucide-react";
import { rateWork, storeTicket, updateTicketStatus } from "../../api/freelancerApi";
import { apiMessage, isAssignedTo, isOwner, normalizeTicket } from "../../utils/freelancer";
import "./WorkFollowUp.css";

// Rating (owner, after delivery) + tickets.
//   - freelancer (took + delivered the work): sees "Raise a ticket" only while the work has no ticket.
//     After that he sees his ticket, where it stands and its status (read-only).
//   - owner (the vendor who posted the work): sees the issue of every ticket and can only change its status.
// Nothing is kept in localStorage: the rating and the tickets come from GET /freelancer-works.

const TICKET_STATUSES = [
    { value: "pending", label: "Pending", Icon: Clock, freelancerText: "Waiting for the vendor to review your ticket." },
    { value: "approved", label: "Approved", Icon: Check, freelancerText: "The vendor approved your ticket." },
    { value: "rejected", label: "Rejected", Icon: X, freelancerText: "The vendor rejected your ticket." },
];
const statusInfo = (s) => TICKET_STATUSES.find((t) => t.value === s) || TICKET_STATUSES[0];

// "[Work #1: Title] payment problem" -> "payment problem"
const issueText = (t) => String(t.description || "").replace(/^\[Work #\d+:[^\]]*\]\s*/, "");

const shortDate = (iso) => {
    const d = iso ? new Date(iso) : null;
    return d && !Number.isNaN(d.getTime()) ? d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "";
};

const initial = (n = "") => (String(n).trim()[0] || "F").toUpperCase();

const TicketBadge = ({ status }) => (
    <span className="wf-badge">
        <i aria-hidden="true" /> {statusInfo(status).label}
    </span>
);

const CardHead = ({ icon: Icon, title, hint, count }) => (
    <div className="wf-head">
        <span className="wf-head-icon"><Icon size={18} /></span>
        <div>
            <h4>{title}</h4>
            {hint && <small>{hint}</small>}
        </div>
        {count != null && <span className="wf-count">{count}</span>}
    </div>
);

// Freelancer: Raised -> Vendor review -> decision
const TicketSteps = ({ status }) => {
    const decided = status !== "pending";
    return (
        <ol className="wf-steps" aria-label="Ticket progress">
            <li className="is-done"><span><Check size={14} /></span>Raised</li>
            <li className={decided ? "is-done" : "is-current"}>
                <span>{decided ? <Check size={14} /> : <Clock size={14} />}</span>Vendor review
            </li>
            <li className={decided ? `is-done is-${status}` : ""}>
                <span>{decided ? (status === "rejected" ? <X size={14} /> : <Check size={14} />) : null}</span>
                {decided ? statusInfo(status).label : "Decision"}
            </li>
        </ol>
    );
};

// Vendor: the issue + a status picker (the only thing the vendor can change)
const OwnerTicket = ({ ticket, onUpdated }) => {
    const [value, setValue] = useState(ticket.status);
    const [busy, setBusy] = useState(false);
    const [err, setErr] = useState("");
    const dirty = value !== ticket.status;

    useEffect(() => setValue(ticket.status), [ticket.status]);

    const save = async () => {
        setBusy(true);
        setErr("");
        try {
            await updateTicketStatus({ ticket_id: Number(ticket.id), status: value });
            onUpdated(ticket.id, value);
        } catch (e) {
            setErr(apiMessage(e));
        } finally {
            setBusy(false);
        }
    };

    return (
        <li className="wf-ticket" data-status={ticket.status}>
            <div className="wf-ticket-top">
                <span className="wf-avatar">{initial(ticket.name)}</span>
                <span className="wf-who">
                    <strong>{ticket.name || "Freelancer"}</strong>
                    <small>{shortDate(ticket.createdAt) || "Raised a ticket"}</small>
                </span>
                <TicketBadge status={ticket.status} />
            </div>

            <div>
                <span className="wf-issue-label">Issue</span>
                <p className="wf-issue">{issueText(ticket)}</p>
            </div>

            <div>
                <span className="wf-issue-label">Update status</span>
                <div className="wf-seg" role="radiogroup" aria-label="Ticket status">
                    {TICKET_STATUSES.map(({ value: v, label, Icon }) => (
                        <button
                            key={v}
                            type="button"
                            role="radio"
                            data-s={v}
                            aria-checked={value === v}
                            disabled={busy}
                            onClick={() => setValue(v)}
                        >
                            <Icon size={14} /> {label}
                        </button>
                    ))}
                </div>
            </div>

            {dirty && (
                <div className="wf-actions">
                    <button type="button" className="fl-btn fl-btn-primary" disabled={busy} onClick={save}>
                        {busy ? "Saving…" : "Save status"}
                    </button>
                    <button type="button" className="fl-btn fl-btn-outline" disabled={busy} onClick={() => setValue(ticket.status)}>
                        Cancel
                    </button>
                </div>
            )}
            {err && <p className="wf-msg is-error" role="alert">{err}</p>}
        </li>
    );
};

const WorkFollowUp = ({ work, user, onChange }) => {
    const a = work.assignment;
    const [rating, setRating] = useState(0);
    const [review, setReview] = useState("");
    // The rating comes from the backend (GET /freelancer-works -> rating). null = not rated yet.
    // "justRated" only keeps the value we just sent until the list is fetched again. Nothing is stored locally.
    const [justRated, setJustRated] = useState(null);
    const [open, setOpen] = useState(false);
    const [text, setText] = useState("");
    const [msg, setMsg] = useState("");
    const [msgError, setMsgError] = useState(false);
    const [busy, setBusy] = useState(false);
    // tickets we just raised / updated, shown at once until the works list is fetched again
    const [localTickets, setLocalTickets] = useState(null);
    useEffect(() => setLocalTickets(null), [work.tickets]);

    const fromApi = work.rating === null || work.rating === undefined || work.rating === "" ? null : Number(work.rating);
    const shownRating = justRated ?? (Number.isFinite(fromApi) ? fromApi : null);
    const owner = isOwner(work, user);
    const freelancer = isAssignedTo(work, user);
    if (!a || (!owner && !freelancer)) return null;

    const allTickets = localTickets ?? work.tickets ?? [];
    // the freelancer only sees the tickets he raised himself
    const myTickets = allTickets.filter((t) => t.userId === String(user.id));

    const setTickets = (next) => {
        setLocalTickets(next);
        onChange?.(work.id, (w) => ({ ...w, tickets: next }));
    };

    const send = async (request, done) => {
        setBusy(true);
        setMsg("");
        setMsgError(false);
        try {
            const res = await request();
            done(res);
        } catch (err) {
            setMsg(apiMessage(err));
            setMsgError(true);
        } finally {
            setBusy(false);
        }
    };

    const submitRating = () =>
        send(
            () => rateWork({ freelancer_work_id: Number(work.id), user_id: Number(a.freelancerId), rating, review }),
            () => setJustRated(rating)
        );

    const submitTicket = () => {
        const description = `[Work #${work.id}: ${work.title}] ${text.trim()}`;
        return send(
            () => storeTicket({
                work_id: Number(work.id),
                user_id: Number(user.id),
                freelancer_id: Number(a.freelancerId),
                name: String(user.name || "").slice(0, 255),
                description,
            }),
            (res) => {
                const body = res?.data?.data ?? res?.data ?? {};
                const created =
                    normalizeTicket(body.ticket ?? body) || {
                        id: `new-${Date.now()}`,
                        userId: String(user.id),
                        freelancerId: String(a.freelancerId),
                        workId: String(work.id),
                        name: user.name || "",
                        description,
                        status: "pending",
                        createdAt: new Date().toISOString(),
                    };
                setTickets([...allTickets, { ...created, userId: created.userId || String(user.id) }]);
                setText("");
                setOpen(false);
                setMsg("Ticket raised. The vendor will review it.");
            }
        );
    };

    const ticketUpdated = (id, status) => {
        setTickets(allTickets.map((t) => (String(t.id) === String(id) ? { ...t, status } : t)));
        setMsg("Ticket status updated.");
        setMsgError(false);
    };

    const canRaise = freelancer && a.taken && a.delivered && myTickets.length === 0;

    return (
        <div className="wf">
            {freelancer && a.taken && !a.delivered && (
                <p className="wf-note">Finish the work and press “Mark delivered”. After delivery, send your payment QR code to the vendor on WhatsApp to get paid.</p>
            )}
            {freelancer && a.delivered && !a.paid && (
                <p className="wf-note">Delivered. Send your payment QR code to the vendor on WhatsApp; the vendor marks it paid.</p>
            )}

            {/* ---------- rating ---------- */}
            {owner && a.delivered && shownRating === null && (
                <div className="wf-card">
                    <CardHead icon={Star} title="Rate this work" hint="How was the freelancer's work?" />
                    <div className="wf-stars">
                        {[1, 2, 3, 4, 5].map((n) => (
                            <button type="button" key={n} className="wf-star" aria-label={`${n} stars`} onClick={() => setRating(n)}>
                                {n <= rating ? "★" : "☆"}
                            </button>
                        ))}
                    </div>
                    <textarea maxLength={1000} placeholder="Your review (optional)" value={review} onChange={(e) => setReview(e.target.value)} />
                    <div className="wf-actions">
                        <button type="button" className="fl-btn fl-btn-primary" disabled={!rating || busy} onClick={submitRating}>Submit rating</button>
                    </div>
                </div>
            )}
            {shownRating !== null && (
                <p className="wf-rating-line" role="img" aria-label={`Rated ${shownRating} out of 5`}>
                    <span className="wf-gold">
                        {[1, 2, 3, 4, 5].map((n) => (n <= Math.round(shownRating) ? "★" : "☆"))}
                    </span>
                    <strong>{shownRating.toFixed(1)}</strong> rating
                </p>
            )}

            {/* ---------- FREELANCER: no ticket yet -> "Raise a ticket" (only after taking + delivering) ---------- */}
            {canRaise && (
                <div className="wf-card wf-raise">
                    <CardHead icon={LifeBuoy} title="Need help with this work?" hint="Payment or any other problem" />
                    {!open ? (
                        <>
                            <p>Raise a ticket and the vendor will review it.</p>
                            <div className="wf-actions">
                                <button type="button" className="fl-btn fl-btn-outline" onClick={() => setOpen(true)}>
                                    <Ticket size={15} /> Raise a ticket
                                </button>
                            </div>
                        </>
                    ) : (
                        <>
                            <textarea
                                autoFocus
                                maxLength={1000}
                                placeholder="Describe the problem (for example: payment not received)"
                                value={text}
                                onChange={(e) => setText(e.target.value)}
                            />
                            <div className="wf-counter">{text.length}/1000</div>
                            <div className="wf-actions">
                                <button type="button" className="fl-btn fl-btn-primary" disabled={!text.trim() || busy} onClick={submitTicket}>
                                    <Send size={14} /> {busy ? "Sending…" : "Send ticket"}
                                </button>
                                <button type="button" className="fl-btn fl-btn-outline" disabled={busy} onClick={() => { setOpen(false); setText(""); }}>
                                    Cancel
                                </button>
                            </div>
                        </>
                    )}
                </div>
            )}

            {/* ---------- FREELANCER: ticket already raised -> issue + where it stands (read-only) ---------- */}
            {freelancer && myTickets.length > 0 && (
                <div className="wf-card">
                    <CardHead icon={Ticket} title="Your ticket" hint="Reviewed by the vendor" count={myTickets.length} />
                    <ul className="wf-tickets">
                        {myTickets.map((t) => (
                            <li key={t.id} className="wf-ticket" data-status={t.status}>
                                <div className="wf-ticket-top">
                                    <span className="wf-who">
                                        <strong>{statusInfo(t.status).freelancerText}</strong>
                                        <small>{shortDate(t.createdAt) || "Just now"}</small>
                                    </span>
                                    <TicketBadge status={t.status} />
                                </div>
                                <TicketSteps status={t.status} />
                                <div>
                                    <span className="wf-issue-label">Your issue</span>
                                    <p className="wf-issue">{issueText(t)}</p>
                                </div>
                            </li>
                        ))}
                    </ul>
                </div>
            )}

            {/* ---------- OWNER (the vendor who posted the work): sees the issue, can only change the status ---------- */}
            {owner && allTickets.length > 0 && (
                <div className="wf-card">
                    <CardHead icon={Ticket} title="Tickets on this work" hint="Review the issue and update its status" count={allTickets.length} />
                    <ul className="wf-tickets">
                        {allTickets.map((t) => (
                            <OwnerTicket key={t.id} ticket={t} onUpdated={ticketUpdated} />
                        ))}
                    </ul>
                </div>
            )}

            {msg && <p className={`wf-msg${msgError ? " is-error" : ""}`} role={msgError ? "alert" : "status"}>{msg}</p>}
        </div>
    );
};

export default WorkFollowUp;