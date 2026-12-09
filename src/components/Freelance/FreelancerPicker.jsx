import { useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { UserCheck } from "lucide-react";
import { assignFreelancerToWork } from "../../api/freelancerApi";
import { useFreelancers } from "../../hooks/useFreelance";
import { apiMessage, normalizeAssignment } from "../../utils/freelancer";
import "./Freelance.css";
import "./FreelancerExtras.css";

const initials = (n = "") =>
  n.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "F";

/**
 * Right-side list of freelancers. The owner taps "Assign" on one of them:
 *   POST /freelancer-assign-work  { freelancer_work_id, user_id }
 * Once the freelancer has taken the work it can no longer be changed.
 *
 * onAssigned(assignment) lets the parent put the new assignment on screen.
 */
const FreelancerPicker = ({ work, onAssigned }) => {
  const { people: allPeople, loading, error: listError } = useFreelancers(true);
  const me = useSelector((s) => s.auth.user);
  // the owner can't give the work to themselves
  const people = useMemo(
    () => allPeople.filter((p) => p.id !== String(me?.id) && p.id !== String(work.ownerId)),
    [allPeople, me, work.ownerId]
  );
  const [query, setQuery] = useState("");
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");

  const locked = !!work.assignment?.taken;
  const currentId = work.assignment?.freelancerId || "";

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return people;
    return people.filter((p) => `${p.name} ${p.phone} ${p.email}`.toLowerCase().includes(q));
  }, [people, query]);

  const assign = async (person) => {
    setError("");
    setBusyId(person.id);
    try {
      const res = await assignFreelancerToWork({
        freelancer_work_id: work.id,
        user_id: person.id,
      });
      const body = res.data?.data ?? res.data ?? {};
      const raw = body.assignment ?? body;
      const assignment =
        normalizeAssignment({ ...raw, user_id: raw.user_id ?? person.id }, person) ||
        normalizeAssignment({ user_id: person.id }, person);
      // a fresh assignment starts with every flag off
      onAssigned?.({ ...assignment, freelancer: person, freelancerId: String(person.id) });
    } catch (err) {
      setError(apiMessage(err));
    } finally {
      setBusyId("");
    }
  };

  return (
    <div>
      <h3 className="fl-action-title">
        <UserCheck size={19} color="#ff6b35" /> Assign a freelancer
      </h3>
      <p className="fl-action-note">
        {locked
          ? "The freelancer has accepted this work, so it can't be changed now."
          : currentId
          ? "Waiting for the freelancer to accept. You can still change who does it."
          : "Choose a freelancer. They will get this work to accept."}
      </p>

      {people.length > 6 && (
        <input
          type="search"
          className="fl-assign-search"
          placeholder="Search freelancers…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      )}

      {loading ? (
        <div className="fl-loading" style={{ padding: "18px 0" }}>
          <span className="fl-spinner" /> Loading freelancers…
        </div>
      ) : (
        <ul className="fl-assign-list">
          {visible.map((p) => {
            const selected = p.id === currentId;
            return (
              <li key={p.id} className={`fl-assign-item ${selected ? "is-selected" : ""}`}>
                <span className="fl-avatar">
                  {p.image ? <img src={p.image} alt="" /> : initials(p.name)}
                </span>
                <span className="fl-assign-who">
                  <strong>{p.name}</strong>
                  {p.phone && <small>{p.phone}</small>}
                </span>
                {selected ? (
                  <span className="fl-status fl-status-green">
                    <i aria-hidden="true" /> Assigned
                  </span>
                ) : (
                  <button
                    type="button"
                    className="fl-btn fl-btn-primary"
                    disabled={locked || !!busyId}
                    onClick={() => assign(p)}
                  >
                    {busyId === p.id ? "Assigning…" : currentId ? "Change" : "Assign"}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {!loading && !listError && visible.length === 0 && (
        <p className="fl-assign-note">No freelancers found.</p>
      )}
      {listError && (
        <div className="fl-alert" role="alert" style={{ marginTop: 10 }}>
          {listError}
        </div>
      )}
      {error && (
        <div className="fl-alert" role="alert" style={{ marginTop: 10 }}>
          {error}
        </div>
      )}
    </div>
  );
};

export default FreelancerPicker;