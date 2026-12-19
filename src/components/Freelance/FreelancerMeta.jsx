import { Star, ExternalLink } from "lucide-react";
import "./FreelancerList.css";

const FreelancerMeta = ({ person }) => (
  <div className="fm">
    {person.position && <span className="fm-role">{person.position}</span>}
    <span className="fm-rating">
      <Star size={14} fill={person.rating ? "currentColor" : "none"} />
      {person.rating ? `${person.rating.toFixed(1)} / 5` : "Not rated yet"}
    </span>
    {person.completed != null && <span>{person.completed} completed</span>}
    {person.links?.map((l) => (
      <a key={l.label} href={l.url} target="_blank" rel="noopener noreferrer">
        {l.label} <ExternalLink size={12} />
      </a>
    ))}
  </div>
);

export default FreelancerMeta;