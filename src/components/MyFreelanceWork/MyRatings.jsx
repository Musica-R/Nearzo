import { useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { Inbox, Star } from "lucide-react";
import useFreelanceWorks, { useFreelancerRatings } from "../../hooks/useFreelance";
import Pagination from "../Freelance/Pagination";
import "./MyFreelanceWork.css";
import "./MyRatings.css";

const PAGE_SIZE = 3; // ratings shown on one page

const day = (d) =>
  d ? new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "";

const Stars = ({ value, size = 15 }) => (
  <span className="mr-stars" role="img" aria-label={`${value} out of 5`}>
    {[1, 2, 3, 4, 5].map((n) => (
      <Star key={n} size={size} fill={n <= Math.round(value) ? "currentColor" : "none"} />
    ))}
  </span>
);

/**
 * "My ratings" - the ratings the logged-in freelancer received.
 *   GET /rate-list?user_id=<me>              -> rating, review, work id, vendor id (user_id)
 *   GET /user-profile-list?user_id=<vendor>  -> the vendor's name
 * The work title comes from the works list.
 */
const MyRatings = () => {
  const user = useSelector((s) => s.auth.user);
  const { ratings, loading, error } = useFreelancerRatings(user?.id);
  const { works } = useFreelanceWorks();
  const [page, setPage] = useState(1);

  const titleOf = useMemo(() => {
    const map = new Map(works.map((w) => [String(w.id), w.title]));
    return (id) => map.get(String(id)) || `Work #${id}`;
  }, [works]);

  const average = ratings.length ? ratings.reduce((sum, r) => sum + r.rating, 0) / ratings.length : 0;
  const pages = Math.max(1, Math.ceil(ratings.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const items = ratings.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  return (
    <section className="mf-card" id="mr-section">
      <div className="mf-head">
        <h3>
          <Star size={18} /> My ratings
        </h3>
        {ratings.length > 0 && (
          <span className="mr-avg">
            <strong>{average.toFixed(1)}</strong> <Stars value={average} size={14} /> · {ratings.length}{" "}
            {ratings.length === 1 ? "rating" : "ratings"}
          </span>
        )}
      </div>

      {loading ? (
        <div className="fl-loading">
          <span className="fl-spinner" /> Loading…
        </div>
      ) : error ? (
        <div className="mf-empty">
          <Inbox size={30} />
          <p>{error}</p>
        </div>
      ) : ratings.length === 0 ? (
        <div className="mf-empty">
          <Inbox size={30} />
          <p>No vendor has rated your work yet.</p>
        </div>
      ) : (
        <ul className="mr-list">
          {items.map((r) => (
            <li key={`${r.workId}-${r.vendorId}-${r.ratedAt}`} className="mr-item">
              <div className="mr-top">
                <Stars value={r.rating} />
                <span className="mr-score">{r.rating}/5</span>
                {r.ratedAt && <time className="mr-date">{day(r.ratedAt)}</time>}
              </div>
              <strong className="mr-work">{titleOf(r.workId)}</strong>
              <p className={`mr-review ${r.review ? "" : "is-empty"}`}>{r.review || "No written review."}</p>
              <span className="mr-by">Rated by {r.vendorName}</span>
            </li>
          ))}
        </ul>
      )}

      {!loading && !error && ratings.length > 0 && (
        <Pagination page={current} pages={pages} onChange={setPage} target="mr-section" />
      )}
    </section>
  );
};

export default MyRatings;