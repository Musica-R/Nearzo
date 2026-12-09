import { Link } from "react-router-dom";
import { CalendarClock, ArrowRight, Building2 } from "lucide-react";
import { categoryThumbs, onImgError } from "../../assets/freelance";
import { formatINR, thumbKey, displayStatus } from "../../utils/freelancer";
import WorkLogo from "./WorkLogo";
import StatusBadge from "./StatusBadge";
import "./Freelance.css";

const shortDate = (d) =>
  d ? new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : "-";

const WorkCard = ({ work }) => (
  <Link to={`/freelance/${work.id}`} className="fl-card">
    <div className="fl-card-media">
      <img
        src={categoryThumbs[thumbKey(work.category)] || categoryThumbs.other}
        alt=""
        loading="lazy"
        onError={onImgError}
      />
      <span className="fl-card-cat">{work.category}</span>
      <span className="fl-card-logo">
        <WorkLogo work={work} size={46} />
      </span>
    </div>

    <div className="fl-card-body">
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
