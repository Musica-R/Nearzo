import { useState } from "react";
import { useFreelancers } from "../../hooks/useFreelance";
import { Star, MapPin, ExternalLink } from "lucide-react";
import Pagination from "./Pagination";
import "./FreelancerList.css";

const FreelancerList = () => {
  const { people, loading, error } = useFreelancers(true);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("rating");
  const [page, setPage] = useState(1);
  const q = query.trim().toLowerCase();
  const list = people
    .filter((p) => `${p.name} ${p.location || ""}`.toLowerCase().includes(q))
    .sort((a, b) =>
      sort === "name"
        ? a.name.localeCompare(b.name)
        : (b[sort] || 0) - (a[sort] || 0) || (b.completed || 0) - (a.completed || 0)
    );
  const pages = Math.max(1, Math.ceil(list.length / 6));
  const current = Math.min(page, pages);

  return (
    <section id="fl-students" className="fs">
      <div className="fl-section-head">
        <div>
          <h2>Student freelancers</h2>
          <p>Open their profile links to see their skills.</p>
        </div>
        <div className="fs-tools">
          <input type="search" aria-label="Search students" placeholder="Search name or location" value={query} onChange={(e) => { setQuery(e.target.value); setPage(1); }} />
          <select aria-label="Sort students" value={sort} onChange={(e) => { setSort(e.target.value); setPage(1); }}>
            <option value="rating">Top rated</option>
            <option value="completed">Most completed</option>
            <option value="name">Name A–Z</option>
          </select>
        </div>
      </div>
      {loading ? (
        <p>Loading students…</p>
      ) : error ? (
        <p role="alert">{String(error)}</p>
      ) : list.length === 0 ? (
        <p>No students found.</p>
      ) : (
        <>
          <div className="fs-grid">
            {list.slice((current - 1) * 6, current * 6).map((p) => (
              <article className="fs-card" key={p.id}>
                <div className="fs-cover" />
                {p.image ? <img className="fs-avatar" src={p.image} alt="" /> : <span className="fs-avatar fs-initial">{p.name[0]?.toUpperCase()}</span>}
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
          <Pagination page={current} pages={pages} onChange={setPage} target="fl-students" />
        </>
      )}
    </section>
  );
};

export default FreelancerList;