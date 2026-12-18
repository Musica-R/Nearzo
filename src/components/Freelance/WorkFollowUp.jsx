import { useState } from "react";
import { rateWork, storeTicket } from "../../api/freelancerApi";
import { apiMessage, isAssignedTo, isOwner } from "../../utils/freelancer";
import "./WorkFollowUp.css";

// QR reminder (freelancer), rating (owner, after delivery), ticket (both, after payment).
// Nothing is kept in localStorage: the rating is the work's own rating from the API.
const WorkFollowUp = ({ work, user }) => {
    const a = work.assignment;
    const [rating, setRating] = useState(0);
    const [review, setReview] = useState("");
    // The rating comes from the backend (GET /freelancer-works -> rating). null = not rated yet.
    // "justRated" only keeps the value we just sent until the list is fetched again. Nothing is stored locally.
    const [justRated, setJustRated] = useState(null);
    const [open, setOpen] = useState(false);
    const [text, setText] = useState("");
    const [msg, setMsg] = useState("");
    const [busy, setBusy] = useState(false);
    const fromApi = work.rating === null || work.rating === undefined || work.rating === "" ? null : Number(work.rating);
    const shownRating = justRated ?? (Number.isFinite(fromApi) ? fromApi : null);
    const owner = isOwner(work, user);
    const freelancer = isAssignedTo(work, user);
    if (!a || (!owner && !freelancer)) return null;

    const send = async (request, done) => {
        setBusy(true);
        setMsg("");
        try {
            await request();
            done();
        } catch (err) {
            setMsg(apiMessage(err));
        } finally {
            setBusy(false);
        }
    };

    const submitRating = () =>
        send(
            () => rateWork({ freelancer_work_id: Number(work.id), user_id: Number(a.freelancerId), rating, review }),
            () => setJustRated(rating)
        );

    const submitTicket = () =>
        send(
            () => storeTicket({
                user_id: Number(user.id),
                freelancer_id: Number(a.freelancerId),
                name: String(user.name || "").slice(0, 255),
                description: `[Work #${work.id}: ${work.title}] ${text.trim()}`,
            }),
            () => { setText(""); setOpen(false); setMsg("Ticket raised. Our team will contact you."); }
        );

    return (
        <div className="wf">
            {freelancer && a.taken && !a.delivered && (
                <p>Finish the work and press “Mark delivered”. After delivery, send your payment QR code to the vendor on WhatsApp to get paid.</p>
            )}
            {freelancer && a.delivered && !a.paid && (
                <p>Delivered. Send your payment QR code to the vendor on WhatsApp; the vendor marks it paid.</p>
            )}
            {owner && a.delivered && shownRating === null && (
                <div>
                    <strong>Rate this work</strong>
                    <div>
                        {[1, 2, 3, 4, 5].map((n) => (
                            <button type="button" key={n} className="wf-star" aria-label={`${n} stars`} onClick={() => setRating(n)}>
                                {n <= rating ? "★" : "☆"}
                            </button>
                        ))}
                    </div>
                    <textarea maxLength={1000} placeholder="Your review (optional)" value={review} onChange={(e) => setReview(e.target.value)} />
                    <button type="button" className="fl-btn fl-btn-primary" disabled={!rating || busy} onClick={submitRating}>Submit rating</button>
                </div>
            )}
            {shownRating !== null && (
                <p role="img" aria-label={`Rated ${shownRating} out of 5`}>
                    <span style={{ color: "#f5a623" }}>
                        {[1, 2, 3, 4, 5].map((n) => (n <= Math.round(shownRating) ? "★" : "☆"))}
                    </span>{" "}
                    <strong>{shownRating.toFixed(1)}</strong> rating
                </p>
            )}
            {a.paid && (
                <>
                    <button type="button" className="fl-btn fl-btn-outline" onClick={() => setOpen(!open)}>
                        {open ? "Close" : "Raise a ticket"}
                    </button>
                    {open && (
                        <>
                            <textarea placeholder="Describe the problem" value={text} onChange={(e) => setText(e.target.value)} />
                            <button type="button" className="fl-btn fl-btn-primary" disabled={!text.trim() || busy} onClick={submitTicket}>Send ticket</button>
                        </>
                    )}
                </>
            )}
            {msg && <p role="status">{msg}</p>}
        </div>
    );
};

export default WorkFollowUp;