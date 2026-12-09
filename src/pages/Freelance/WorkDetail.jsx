import { Link, useParams } from "react-router-dom";
import { useSelector } from "react-redux";
import { ArrowLeft, CalendarClock, SearchX, Hourglass } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa6";
import useFreelanceWorks from "../../hooks/useFreelance";
import { formatINR, isAssignedTo, isOwner, thumbKey } from "../../utils/freelancer";
import { categoryThumbs, onImgError } from "../../assets/freelance";
import { toIndianNumber, toWhatsAppUrl } from "../../utils/booking";
import WorkLogo from "../../components/Freelance/WorkLogo";
import StatusBadge from "../../components/Freelance/StatusBadge";
import FlowTracker from "../../components/Freelance/FlowTracker";
import FreelancerPicker from "../../components/Freelance/FreelancerPicker";
import AssignmentChecklist from "../../components/Freelance/AssignmentChecklist";
import "../../components/Freelance/Freelance.css";
import "../../components/Freelance/FreelancerExtras.css";

const fullDate = (d) =>
  d ? new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "-";

const initials = (n = "") =>
  n.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "?";

const showPhone = (p) => `+91 ${toIndianNumber(p)?.slice(2) || p}`;

const Person = ({ label, name, phone, image, reveal }) => (
  <div className="fl-person">
    <span className="fl-avatar">{image ? <img src={image} alt="" /> : initials(name)}</span>
    <div>
      <small>{label}</small>
      <strong>{name}</strong>
      {phone && reveal ? (
        <span>{showPhone(phone)}</span>
      ) : phone ? (
        <span className="fl-locked">Number shown to the people on this work</span>
      ) : null}
    </div>
  </div>
);

const WorkDetail = () => {
  const { id } = useParams();
  const { works, loading, error, reload, updateWork } = useFreelanceWorks();
  const user = useSelector((s) => s.auth.user);

  const work = works.find((w) => w.id === String(id));

  if (loading) {
    return (
      <div className="fl-page">
        <div className="fl-container fl-page-title">
          <div className="fl-loading">
            <span className="fl-spinner" /> Loading work…
          </div>
        </div>
      </div>
    );
  }

  if (!work) {
    return (
      <div className="fl-page">
        <div className="fl-container fl-page-title">
          <div className="fl-empty">
            <SearchX size={36} />
            <h3>{error ? "Couldn't load this work" : "Work not found"}</h3>
            <p>{error || "It may have been removed."}</p>
            <Link to="/freelance" className="fl-btn fl-btn-primary" style={{ marginTop: 14 }}>
              Browse works
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const owner = isOwner(work, user);
  const freelancer = isAssignedTo(work, user);
  const involved = owner || freelancer;
  const a = work.assignment;

  // after the owner assigns someone: show it now, then re-read the list quietly
  const handleAssigned = (assignment) => {
    updateWork(work.id, (w) => ({ ...w, assignment }));
    reload({ silent: true });
  };

  /* ---------- the action panel (right side) ---------- */
  let panel;
  if (owner) {
    panel = (
      <>
        <p className="fl-action-note" style={{ marginBottom: 12 }}>
          This is your work. Only another freelancer can accept it, you choose who below.
        </p>
        <FreelancerPicker work={work} onAssigned={handleAssigned} />
        {a && (
          <div style={{ marginTop: 18 }}>
            <h3 className="fl-action-title">Progress</h3>
            <AssignmentChecklist work={work} user={user} onChange={updateWork} />
          </div>
        )}
      </>
    );
  } else if (freelancer) {
    panel = (
      <>
        <h3 className="fl-action-title">{a?.taken ? "You are on this work" : "Work assigned to you"}</h3>
        <p className="fl-action-note">
          {a?.taken
            ? `Deliver by ${fullDate(work.deadline)} and keep the owner updated on WhatsApp.`
            : "The owner picked you for this work. Accept it to get started."}
        </p>
        <AssignmentChecklist work={work} user={user} onChange={updateWork} />
      </>
    );
  } else {
    const chat = toWhatsAppUrl(work.whatsapp, `Hello, I'm interested in "${work.title}" on Thozhaa.`);
    panel = (
      <>
        <h3 className="fl-action-title">
          <Hourglass size={19} color="#ff6b35" /> {a ? "Already assigned" : "Waiting for the owner"}
        </h3>
        <p className="fl-action-note">
          {a
            ? "The owner has assigned this work to another freelancer."
            : "The work owner picks a freelancer for this work. You'll see it under My works if it is assigned to you."}
        </p>
        {chat && !a && (
          <a className="fl-btn fl-btn-wa fl-btn-block" href={chat} target="_blank" rel="noopener noreferrer">
            <FaWhatsapp size={18} /> Message the owner
          </a>
        )}
        <Link to="/freelance" className="fl-btn fl-btn-outline fl-btn-block" style={{ marginTop: 10 }}>
          Browse works
        </Link>
      </>
    );
  }

  return (
    <div className="fl-page">
      <div className="fl-container fl-page-title">
        <Link to="/freelance" className="fl-back">
          <ArrowLeft size={16} /> Back to works
        </Link>
      </div>

      <div className="fl-container fl-detail">
        {/* ---------- Left: the work ---------- */}
        <div className="fl-stack">
          <section className="fl-panel fl-detail-top">
            <div className="fl-detail-banner">
              <img
                src={categoryThumbs[thumbKey(work.category)] || categoryThumbs.other}
                alt=""
                onError={onImgError}
              />
              <WorkLogo work={work} size={64} />
            </div>
            <div className="fl-detail-head">
              <div className="fl-detail-brand">
                {work.company && (
                  <>
                    <span>{work.company}</span>
                    <span>·</span>
                  </>
                )}
                <span>{work.category}</span>
                <StatusBadge work={work} />
              </div>
              <h1>{work.title}</h1>
              <div className="fl-facts">
                <div className="fl-fact is-amount">
                  <small>Amount</small>
                  <strong>{formatINR(work.amount)}</strong>
                </div>
                <div className="fl-fact">
                  <small>Deadline</small>
                  <strong>
                    <CalendarClock size={14} style={{ verticalAlign: "-2px" }} /> {fullDate(work.deadline)}
                  </strong>
                </div>
                <div className="fl-fact">
                  <small>Posted</small>
                  <strong>{fullDate(work.createdAt)}</strong>
                </div>
              </div>
            </div>
          </section>

          <section className="fl-panel">
            <h3>About this work</h3>
            <p className="fl-desc">{work.description}</p>
          </section>

          <section className="fl-panel">
            <h3>Work progress</h3>
            <FlowTracker work={work} />
          </section>
        </div>

        {/* ---------- Right: freelancer list / status ---------- */}
        <aside className="fl-sticky">
          <section className="fl-panel">{panel}</section>

          <section className="fl-panel">
            <h3>People</h3>
            <Person
              label="Work owner"
              name={work.ownerName || work.company || "Work owner"}
              phone={work.whatsapp}
              reveal={involved}
            />
            {a ? (
              <Person
                label="Assigned freelancer"
                name={a.freelancer?.name || "Freelancer"}
                phone={a.freelancer?.phone}
                image={a.freelancer?.image}
                reveal={involved}
              />
            ) : (
              <div className="fl-person">
                <span className="fl-avatar" style={{ background: "#e4e8f0", color: "#667085" }}>?</span>
                <div>
                  <small>Assigned freelancer</small>
                  <strong>Nobody yet</strong>
                </div>
              </div>
            )}
          </section>

          <section className="fl-panel">
            <h3>Amount</h3>
            <div className="fl-pay-row">
              <span>Work amount</span>
              <strong>{formatINR(work.amount)}</strong>
            </div>
            <div className="fl-pay-state">{a?.paid ? "Paid by the owner" : "Not paid yet"}</div>
          </section>
        </aside>
      </div>
    </div>
  );
};

export default WorkDetail;