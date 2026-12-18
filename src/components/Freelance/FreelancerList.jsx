import { useMemo } from "react";
import { useFreelancers } from "../../hooks/useFreelance";
import { Star, MapPin, ExternalLink } from "lucide-react";
import "./FreelancerList.css";

const DEFAULT_AVATAR = "/assets/pronew.jpg";
const TOP_COUNT = 6;

// if the profile image fails to load, fall back to /assets/pronew.jpg (once, to avoid a loop)
const onAvatarError = (e) => {
  if (!e.currentTarget.src.endsWith(DEFAULT_AVATAR)) {
    e.currentTarget.src = DEFAULT_AVATAR;
  }
};

const FreelancerList = () => {
  const { people, loading, error } = useFreelancers(true);

  // only the 6 best students: highest rating first, then most completed works, then name
  const list = useMemo(
    () =>
      [...people]
        .sort(
          (a, b) =>
            (b.rating || 0) - (a.rating || 0) ||
            (b.completed || 0) - (a.completed || 0) ||
            String(a.name).localeCompare(String(b.name))
        )
        .slice(0, TOP_COUNT),
    [people]
  );

  return (
    <section id="fl-students" className="fs">
      <div className="fl-section-head">
        <div>
          <h2>Top student freelancers</h2>
          <p>Our top {TOP_COUNT} students by rating. Open their profile links to see their skills.</p>
        </div>
      </div>
      {loading ? (
        <p>Loading students…</p>
      ) : error ? (
        <p role="alert">{String(error)}</p>
      ) : list.length === 0 ? (
        <p>No students found.</p>
      ) : (
        <div className="fs-grid">
          {list.map((p) => (
            <article className="fs-card" key={p.id}>
              <div className="fs-cover" />
              <img
                className="fs-avatar"
                src={p.image || DEFAULT_AVATAR}
                alt={p.name || ""}
                loading="lazy"
                onError={onAvatarError}
              />
              <h3>{p.name}</h3>
              <p className="fs-place"><MapPin size={13} /> {p.location || "Location not added"}</p>
              <div className="fs-nums">
                <div>
                  <strong><Star size={15} fill={p.rating ? "currentColor" : "none"} /> {p.rating ? p.rating.toFixed(1) : "New"}</strong>
                  <span>Rating</span>
                </div>
                <div>
                  <strong>{p.completed || 0}</strong>
                  <span>Completed</span>
                </div>
              </div>
              <div className="fs-links">
                {p.links?.length ? (
                  p.links.map((l) => (
                    <a key={l.label} href={l.url} target="_blank" rel="noopener noreferrer">
                      {l.label} <ExternalLink size={12} />
                    </a>
                  ))
                ) : (
                  <small>No profile links yet</small>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
};

export default FreelancerList;