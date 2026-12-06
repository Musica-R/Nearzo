import { Link } from "react-router-dom";
import { CalendarClock, ArrowRight, UserRound } from "lucide-react";
import { categoryThumbs, onImgError } from "../../assets/freelance";
import { categoryLabel, formatINR } from "../../utils/freelanceStore";
import WorkLogo from "./WorkLogo";
import StatusBadge from "./StatusBadge";
import "./Freelance.css";

const shortDate = (iso) =>
  new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

const WorkCard = ({ work }) => (
  <Link to={`/freelance/${work.id}`} className="fl-card">
    <div className="fl-card-media">
      <img src={categoryThumbs[work.category] || categoryThumbs.other} alt="" loading="lazy" onError={onImgError} />
      <span className="fl-card-cat">{categoryLabel(work.category)}</span>
      <span className="fl-card-logo">
        <WorkLogo work={work} size={46} />
      </span>
    </div>

    <div className="fl-card-body">
      <div className="fl-card-brand">
        <span>{work.brand || work.owner.name}</span>
        <StatusBadge work={work} />
      </div>
      <h4 className="fl-card-title">{work.title}</h4>

      <div className="fl-card-meta">
        <span>
          <UserRound size={13} /> {work.owner.name}
        </span>
        <span>
          <CalendarClock size={13} /> By {shortDate(work.deadline)}
        </span>
      </div>
    </div>

    <div className="fl-card-foot">
      <div className="fl-card-amount">
        <small>Budget</small>
        <strong>{formatINR(work.budget)}</strong>
      </div>
      <span className="fl-card-cta">
        {work.status === "open" ? "View & take" : "View work"} <ArrowRight size={14} />
      </span>
    </div>
  </Link>
);

export default WorkCard;
