import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import {
  Search,
  PlusCircle,
  ClipboardList,
  UserCheck,
  PackageCheck,
  BadgeCheck,
  GraduationCap,
  Inbox,
} from "lucide-react";
import useFreelanceWorks from "../../hooks/useFreelance";
import { WORK_CATEGORIES, displayStatus, formatINR, isAssignedTo, isOwner } from "../../utils/freelancer";
import { getUserRole } from "../../utils/role";
import WorkCard from "../../components/Freelance/WorkCard";
import FreelancerList from "../../components/Freelance/FreelancerList";
import Pagination from "../../components/Freelance/Pagination";
import "../../components/Freelance/Freelance.css";
import "../../components/Freelance/FreelancerExtras.css";
import "./FreelancePage.css";

const HOW_IT_WORKS = [
  { Icon: ClipboardList, title: "1. Work is posted", text: "A vendor posts the work with the amount and the deadline." },
  { Icon: UserCheck, title: "2. Owner assigns", text: "The owner picks a student by rating and profile." },
  { Icon: PackageCheck, title: "3. Accept & get paid", text: "Accept the work, send your QR on WhatsApp and get paid." },
  { Icon: BadgeCheck, title: "4. Deliver & rate", text: "Deliver the work, then the owner rates and finishes it." },
];

const Freelance = () => {
  const { works, loading, error, reload } = useFreelanceWorks();
  const user = useSelector((s) => s.auth.user);
  const canPost = getUserRole(user) === "vendor"; // this page is only reachable with the Freelancer type

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [show, setShow] = useState("all"); // all | open | mine

  const stats = useMemo(() => {
    const open = works.filter((w) => displayStatus(w) === "open");
    return {
      open: open.length,
      amount: open.reduce((sum, w) => sum + w.amount, 0),
      finished: works.filter((w) => displayStatus(w) === "finished").length,
    };
  }, [works]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return works.filter((w) => {
      if (show === "open" && displayStatus(w) !== "open") return false;
      if (show === "mine" && !(isOwner(w, user) || isAssignedTo(w, user))) return false;
      if (category !== "all" && w.category !== category) return false;
      if (!q) return true;
      return [w.title, w.description, w.company, w.category].some((t) =>
        String(t || "").toLowerCase().includes(q)
      );
    });
  }, [works, query, category, show, user]);

  // 6 works per page; a new search or filter goes back to page 1
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [query, category, show]);
  const pages = Math.max(1, Math.ceil(visible.length / 6));
  const current = Math.min(page, pages);

  const chip = (active, label, onClick) => (
    <button key={label} type="button" className={`fp-option ${active ? "is-active" : ""}`} aria-pressed={active} onClick={onClick}>
      {label}
    </button>
  );

  return (
    <div className="fl-page fp">
      <div className="fl-container">
        <header className="fp-hero">
          <div>
            <span className="fp-eyebrow"><GraduationCap size={15} /> Student Entrepreneur</span>
            <h1>Find work. <span>Get it done</span> and earn.</h1>
            <p>Take on works posted by vendors and track every step in one place.</p>
            <div className="fp-actions">
              <a href="#fl-works" className="fl-btn fl-btn-primary">Browse works</a>
              {canPost && (
                <Link to="/become-vendor" className="fl-btn fp-light"><PlusCircle size={17} /> Post a work</Link>
              )}
              <a href="#fl-students" className="fl-btn fp-light">View students</a>
            </div>
          </div>
          <dl className="fp-stats">
            <div><dt>Open works</dt><dd>{stats.open}</dd></div>
            <div><dt>Up for grabs</dt><dd>{formatINR(stats.amount)}</dd></div>
            <div><dt>Finished</dt><dd>{stats.finished}</dd></div>
          </dl>
        </header>

        <ol className="fp-steps">
          {HOW_IT_WORKS.map(({ Icon, title, text }) => (
            <li key={title}>
              <Icon size={20} />
              <strong>{title}</strong>
              <span>{text}</span>
            </li>
          ))}
        </ol>

        <div className="fp-layout" id="fl-works">
          <aside className="fp-filters">
            <label className="fp-search">
              <Search size={16} />
              <input type="search" aria-label="Search works" placeholder="Search works" value={query} onChange={(e) => setQuery(e.target.value)} />
            </label>
            <h3>Show</h3>
            <div className="fp-options">
              {[["all", "All works"], ["open", "Open"], ["mine", "My works"]].map(([key, label]) =>
                chip(show === key, label, () => setShow(key))
              )}
            </div>
            <h3>Category</h3>
            <div className="fp-options">
              {chip(category === "all", "All categories", () => setCategory("all"))}
              {WORK_CATEGORIES.map((c) => chip(category === c, c, () => setCategory(c)))}
            </div>
          </aside>

          <main className="fp-results">
            <div className="fp-head">
              <h2>Available works <small>{visible.length}</small></h2>
              <Link to="/profile/freelance-work" className="fl-btn fl-btn-outline">My works</Link>
            </div>
            {loading ? (
              <div className="fl-loading"><span className="fl-spinner" /> Loading works…</div>
            ) : error ? (
              <div className="fl-empty">
                <Inbox size={34} />
                <h3>Couldn’t load the works</h3>
                <p>{error}</p>
                <button type="button" className="fl-btn fl-btn-primary" onClick={() => reload()}>Try again</button>
              </div>
            ) : visible.length === 0 ? (
              <div className="fl-empty">
                <Inbox size={34} />
                <h3>No works found</h3>
                <p>Try another category or search.</p>
              </div>
            ) : (
              <>
                <div className="fl-grid">
                  {visible.slice((current - 1) * 6, current * 6).map((work) => <WorkCard key={work.id} work={work} />)}
                </div>
                <Pagination page={current} pages={pages} onChange={setPage} target="fl-works" />
              </>
            )}
          </main>
        </div>

        <FreelancerList />
      </div>
    </div>
  );
};

export default Freelance;