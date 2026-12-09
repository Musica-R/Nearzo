import { useMemo, useState } from "react";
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
import { onImgError } from "../../assets/freelance";
import { getUserRole } from "../../utils/role";
import WorkCard from "../../components/Freelance/WorkCard";
import "../../components/Freelance/Freelance.css";
import "../../components/Freelance/FreelancerExtras.css";

const HOW_IT_WORKS = [
  { Icon: ClipboardList, title: "1. Work is posted", text: "A vendor posts the work with the amount and the deadline." },
  { Icon: UserCheck, title: "2. Owner assigns", text: "The owner picks a freelancer from the list of students." },
  { Icon: PackageCheck, title: "3. Take & deliver", text: "The freelancer takes the work and marks it delivered." },
  { Icon: BadgeCheck, title: "4. Pay & finish", text: "The owner marks the payment and finishes the work." },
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

  return (
    <div className="fl-page">
      {/* ---------- Hero ---------- */}
      <section className="fl-hero">
        <div className="fl-container fl-hero-inner">
          <div>
            <span className="fl-eyebrow">
              <GraduationCap size={14} /> Student Entrepreneur
            </span>
            <h1>
              Find work. <span>Get it done</span> and earn.
            </h1>
            <p>
              Browse the works posted by vendors. When an owner assigns a work to you, take it,
              deliver it and track every step right here.
            </p>

            <div className="fl-hero-actions">
              {canPost && (
                <Link to="/become-vendor" className="fl-btn fl-btn-primary">
                  <PlusCircle size={18} /> Post a work
                </Link>
              )}
              <a href="#fl-works" className="fl-btn fl-btn-ghost">
                Browse works
              </a>
            </div>

            <div className="fl-hero-stats">
              <div>
                <strong>{stats.open}</strong>
                <span>Open works</span>
              </div>
              <div>
                <strong>{formatINR(stats.amount)}</strong>
                <span>Up for grabs</span>
              </div>
              <div>
                <strong>{stats.finished}</strong>
                <span>Finished</span>
              </div>
            </div>
          </div>

          <div className="fl-hero-art" aria-hidden="true">
            <img src="/assets/free.webp" alt="" onError={onImgError} />
          </div>
        </div>
      </section>

      <div className="fl-container">
        {/* ---------- How it works ---------- */}
        <div className="fl-steps">
          {HOW_IT_WORKS.map(({ Icon, title, text }) => (
            <div className="fl-step" key={title}>
              <span className="fl-step-icon">
                <Icon size={20} />
              </span>
              <div>
                <strong>{title}</strong>
                <span>{text}</span>
              </div>
            </div>
          ))}
        </div>

        {/* ---------- Works ---------- */}
        <div className="fl-section-head" id="fl-works">
          <div>
            <h2>Available works</h2>
            <p>Open a work to see the details and its progress.</p>
          </div>
          <Link to="/profile" className="fl-btn fl-btn-outline">
            My works
          </Link>
        </div>

        <div className="fl-toolbar">
          <label className="fl-search">
            <Search size={17} />
            <input
              type="search"
              placeholder="Search poster, website, reels…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <div className="fl-chips" role="group" aria-label="Show">
            {[
              ["all", "All works"],
              ["open", "Open"],
              ["mine", "My works"],
            ].map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={`fl-chip ${show === key ? "is-active" : ""}`}
                onClick={() => setShow(key)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="fl-chips" style={{ marginBottom: 22 }} role="group" aria-label="Category">
          <button
            type="button"
            className={`fl-chip ${category === "all" ? "is-active" : ""}`}
            onClick={() => setCategory("all")}
          >
            All categories
          </button>
          {WORK_CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              className={`fl-chip ${category === c ? "is-active" : ""}`}
              onClick={() => setCategory(c)}
            >
              {c}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="fl-loading">
            <span className="fl-spinner" /> Loading works…
          </div>
        ) : error ? (
          <div className="fl-empty">
            <Inbox size={34} />
            <h3>Couldn't load the works</h3>
            <p>{error}</p>
            <button
              type="button"
              className="fl-btn fl-btn-primary"
              style={{ marginTop: 14 }}
              onClick={() => reload()}
            >
              Try again
            </button>
          </div>
        ) : visible.length === 0 ? (
          <div className="fl-empty">
            <Inbox size={34} />
            <h3>No works found</h3>
            <p>Try another category or search.</p>
          </div>
        ) : (
          <div className="fl-grid">
            {visible.map((work) => (
              <WorkCard key={work.id} work={work} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Freelance;
