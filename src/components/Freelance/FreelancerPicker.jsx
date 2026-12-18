import { useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { MessageCircle, UserCheck } from "lucide-react";
import { assignFreelancerToWork, reassignWork, fetchAssignmentsForWork } from "../../api/freelancerApi";
import { useFreelancers } from "../../hooks/useFreelance";
import FreelancerMeta from "./FreelancerMeta";
import { apiMessage, normalizeAssignment } from "../../utils/freelancer";
import { toWhatsAppUrl } from "../../utils/booking";
import "./Freelance.css";
import "./FreelancerExtras.css";

const PREVIEW_COUNT = 5; // freelancer profiles shown before "Show all"

// "Chat on WhatsApp" link to a freelancer (null when they have no number)
const waLink = (person, work, from) =>
  toWhatsAppUrl(
    person?.phone,
    `Hello ${person?.name}, this is ${from?.name || "the work owner"} about "${work.title}" (Work ID: ${work.id}) on Thozhaa.`
  );

const WaButton = ({ person, work, from }) => {
  const href = waLink(person, work, from);
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="fl-btn fl-btn-outline"
      aria-label={`Chat with ${person.name} on WhatsApp`}
    >
      <MessageCircle size={14} /> WhatsApp
    </a>
  );
};

const initials = (n = "") =>
  n.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "F";

/**
 * Right-side list of freelancers. The owner taps "Assign" on one of them:
 *   POST /freelancer-assign-work  { freelancer_work_id, user_id }
 * When the POST succeeds, the saved assignment is read back from
 *   GET /freelancer-assignments?freelancer_work_id=<id>
 * and that fresh record is what goes on screen.
 *
 * Before anyone is assigned: only the top 5 freelancers by rating are shown.
 * After the owner assigns someone: ONLY the assigned freelancer's profile is
 * shown - the other freelancers (and their images) are hidden. Until the
 * freelancer accepts, "Change freelancer" brings the list back.
 * Once the freelancer has taken (accepted) the work, the change part is
 * hidden for good: no "Change freelancer" button and no list.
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
  const [showAll, setShowAll] = useState(false);
  const [changing, setChanging] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");

  // the owner can change the freelancer only until the freelancer accepts (takes) the work
  const taken = !!work.assignment?.taken;
  const locked = taken || !!work.assignment?.paid;
  const currentId = work.assignment?.freelancerId || "";

  // the assigned freelancer: from the list (has the image), else from the assignment itself
  const assignedPerson = useMemo(() => {
    if (!currentId) return null;
    return people.find((p) => p.id === currentId) || work.assignment?.freelancer || null;
  }, [people, currentId, work.assignment]);

  // only the top 5: highest rating first, then most completed works
  const filtered = useMemo(
    () =>
      [...people]
        .sort((a, b) => (b.rating || 0) - (a.rating || 0) || (b.completed || 0) - (a.completed || 0))
        .slice(0, 5),
    [people]
  );

  const searching = query.trim().length > 0;
  const visible = showAll || searching ? filtered : filtered.slice(0, PREVIEW_COUNT);
  const hiddenCount = filtered.length - visible.length;

  // list of other freelancers only while nobody is assigned, or while the owner is changing the choice
  const showList = !currentId || (changing && !locked);

  const assign = async (person) => {
    setError("");
    setBusyId(person.id);
    try {
      const res = currentId
        ? await reassignWork({ freelancer_work_id: work.id, old_user_id: currentId, new_user_id: person.id })
        : await assignFreelancerToWork({ freelancer_work_id: work.id, user_id: person.id });
      const body = res.data?.data ?? res.data ?? {};
      const posted = body.assignment ?? body;

      // 1) what the POST answered (used only if the GET below fails)
      let assignment =
        normalizeAssignment({ ...posted, user_id: posted.user_id ?? person.id }, person) ||
        normalizeAssignment({ user_id: person.id }, person);

      // 2) POST was successful -> fetch the updated assignment for this work
      try {
        const latest = await fetchAssignmentsForWork(work.id);
        const rows = latest.data?.data ?? latest.data ?? [];
        const list = Array.isArray(rows) ? rows : [];
        // the row of the freelancer just assigned, otherwise the newest row
        const fresh =
          [...list].reverse().find((r) => String(r.user_id) === String(person.id)) ||
          list[list.length - 1];
        const fromApi = normalizeAssignment(fresh, person);
        if (fromApi) assignment = fromApi;
      } catch {
        // keep the POST answer; the quiet reload in the page will correct it
      }

      onAssigned?.({ ...assignment, freelancer: person, freelancerId: String(person.id) });
      // back to the single assigned profile
      setChanging(false);
      setQuery("");
      setShowAll(false);
    } catch (err) {
      setError(apiMessage(err));
    } finally {
      setBusyId("");
    }
  };

  return (
    <div>
      <h3 className="fl-action-title">
        <UserCheck size={19} color="#ff6b35" /> {currentId ? "Assigned freelancer" : "Assign a freelancer"}
      </h3>
      <p className="fl-action-note">
        {locked
          ? taken
            ? "The freelancer has accepted this work."
            : "This work has been paid, so it can't be changed now."
          : currentId
          ? "You can still change who does it."
          : "Choose a freelancer. They will get this work to accept."}
      </p>

      {/* ---------- assigned: only this freelancer's profile ---------- */}
      {currentId && assignedPerson && (
        <ul className="fl-assign-list">
          <li className="fl-assign-item is-selected">
            <span className="fl-avatar">
              {assignedPerson.image ? <img src={assignedPerson.image} alt="" /> : initials(assignedPerson.name)}
            </span>
            <span className="fl-assign-who">
              <strong>{assignedPerson.name}</strong>
              {assignedPerson.phone && <small>{assignedPerson.phone}</small>}
            </span>
            <WaButton person={assignedPerson} work={work} from={me} />
            <span className="fl-status fl-status-green">
              <i aria-hidden="true" /> {taken ? "Accepted" : "Assigned"}
            </span>
          </li>
        </ul>
      )}

      {/* "Change freelancer" only until the freelancer accepts the work */}
      {currentId && !locked && (
        <button
          type="button"
          className="fl-btn fl-btn-outline fl-btn-block"
          style={{ marginTop: 10 }}
          onClick={() => setChanging((v) => !v)}
        >
          {changing ? "Keep this freelancer" : "Change freelancer"}
        </button>
      )}

      {/* ---------- list of freelancers (nobody assigned yet, or changing) ---------- */}
      {showList && (
        <>
          {(showAll || people.length > PREVIEW_COUNT) && (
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
              {visible
                .filter((p) => p.id !== currentId)
                .map((p) => (
                  <li key={p.id} className="fl-assign-item">
                    <span className="fl-avatar">
                      {p.image ? <img src={p.image} alt="" /> : initials(p.name)}
                    </span>
                    <span className="fl-assign-who">
                      <strong>{p.name}</strong>
                      {p.phone && <small>{p.phone}</small>}
                    </span>
                    <WaButton person={p} work={work} from={me} />
                    <button
                      type="button"
                      className="fl-btn fl-btn-primary"
                      disabled={locked || !!busyId}
                      onClick={() => assign(p)}
                    >
                      {busyId === p.id ? "Assigning…" : currentId ? "Change" : "Assign"}
                    </button>
                    <FreelancerMeta person={p} />
                  </li>
                ))}
            </ul>
          )}

          {!loading && hiddenCount > 0 && (
            <button
              type="button"
              className="fl-btn fl-btn-outline fl-btn-block"
              style={{ marginTop: 10 }}
              onClick={() => setShowAll(true)}
            >
              Show all {filtered.length} freelancers
            </button>
          )}

          {!loading && !listError && filtered.length === 0 && (
            <p className="fl-assign-note">No freelancers found.</p>
          )}
        </>
      )}

      {listError && showList && (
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