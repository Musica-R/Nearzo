import { Link } from "react-router-dom";
import { CalendarClock, ArrowRight, Building2 } from "lucide-react";
import { formatINR, displayStatus } from "../../utils/freelancer";
import StatusBadge from "./StatusBadge";
import "./Freelance.css";

const FREE_IMG = "/assets/free.jpg";

const shortDate = (d) =>
  d ? new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : "-";

// if the profile image fails to load, fall back to /assets/free.jpg (once, to avoid a loop)
const onProfileImgError = (e) => {
  if (!e.currentTarget.src.endsWith(FREE_IMG)) {
    e.currentTarget.src = FREE_IMG;
  }
};

const WorkCard = ({ work }) => (
  <Link to={`/freelance/${work.id}`} className="fl-card">
    <div className="fl-card-media">
      <img
        src={work.image || FREE_IMG}
        alt={work.company || work.title || ""}
        loading="lazy"
        onError={onProfileImgError}
      />
      <span className="fl-card-cat">{work.category}</span>
    </div>

    <div className="fl-card-body" style={{ paddingTop: 16 }}>
      <div className="fl-card-brand">
        <span>{work.company || work.ownerName || "Work"}</span>
        <StatusBadge work={work} />
      </div>
      <h4 className="fl-card-title">{work.title}</h4>

      <div className="fl-card-meta">
        {work.company && (
          <span>
            <Building2 size={13} /> {work.company}
          </span>
        )}
        <span>
          <CalendarClock size={13} /> By {shortDate(work.deadline)}
        </span>
      </div>
    </div>

    <div className="fl-card-foot">
      <div className="fl-card-amount">
        <small>Amount</small>
        <strong>{formatINR(work.amount)}</strong>
      </div>
      <span className="fl-card-cta">
        {displayStatus(work) === "open" ? "View work" : "View details"} <ArrowRight size={14} />
      </span>
    </div>
  </Link>
);

export default WorkCard;