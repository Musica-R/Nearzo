import { useState } from "react";
import { rateWork, storeTicket } from "../../api/freelancerApi";
import { apiMessage, isAssignedTo, isOwner } from "../../utils/freelancer";
import "./WorkFollowUp.css";

// QR reminder (freelancer), rating (owner, after delivery), ticket (both, after payment)
const WorkFollowUp = ({ work, user }) => {
    const a = work.assignment;
    const ratedKey = `rated_${work.id}_${a?.freelancerId}`;
    const [rating, setRating] = useState(0);
    const [review, setReview] = useState("");
    const [rated, setRated] = useState(() => !!localStorage.getItem(ratedKey));
    const [open, setOpen] = useState(false);
    const [text, setText] = useState("");
    const [msg, setMsg] = useState("");
    const [busy, setBusy] = useState(false);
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
            () => { localStorage.setItem(ratedKey, "1"); setRated(true); }
        );

    const submitTicket = () =>
        send(
            () => storeTicket({ user_id: user.id, name: user.name, description: `[Work #${work.id}: ${work.title}] ${text.trim()}` }),
            () => { setText(""); setOpen(false); setMsg("Ticket raised. Our team will contact you."); }
        );

    return (
        <div className="wf">
            {freelancer && a.taken && !a.paid && (
                <p>Send your payment QR code to the vendor on WhatsApp to get paid. After payment, press “Mark delivered”.</p>
            )}
            {owner && a.delivered && !rated && (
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
            {owner && rated && <p>Thanks, your rating is saved.</p>}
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
