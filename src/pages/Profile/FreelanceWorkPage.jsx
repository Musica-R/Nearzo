import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { Briefcase, Send, Inbox, FileText, ChevronRight } from "lucide-react";
import { getUserRole, hasFreelancerType } from "../../utils/role";
import MyFreelanceWork from "../../components/MyFreelanceWork/MyFreelanceWork";
import WorkProposals from "../../components/MyFreelanceWork/WorkProposals";
import "../../components/Freelance/Freelance.css";
import "../../components/Freelance/WorkFollowUp.css";
import "./Profile.css";
import "./FreelanceWorkPage.css";

/* ---------- Sidebar ---------- */
const NavButton = ({ active, onClick, Icon, children, sub = false }) => (
  <button
    type="button"
    className={`fwp-item ${sub ? "is-sub" : ""} ${active ? "is-active" : ""}`}
    aria-current={active ? "page" : undefined}
    onClick={onClick}
  >
    {Icon && (
      <span className="fwp-ico">
        <Icon size={sub ? 14 : 16} />
      </span>
    )}
    <span className="fwp-label">{children}</span>
    <ChevronRight size={15} className="fwp-go" />
  </button>
);

const FreelanceWorkPage = () => {
  const user = useSelector((s) => s.auth.user);
  const isVendor = getUserRole(user) === "vendor";
  // posted | assigned | proposals   (null = the first one that exists for this account)
  const [chosen, setView] = useState(null);
  const view = chosen || (isVendor ? "posted" : "assigned");

  if (!user) return <Navigate to="/login" replace />;
  if (!hasFreelancerType(user)) return <Navigate to="/freelancer-profile" replace />;

  const inWork = view === "posted" || view === "assigned";
  const workTab = isVendor ? view : "assigned";

  return (
    <div className="section profile-page">
      <div className="container">
        <p>
          <Link to="/profile">Back to profile</Link>
        </p>

        <div className="profile-layout">
          {/* ---------- Sidebar ---------- */}
          <aside className="profile-side">
            <nav className="profile-card fwp-nav" aria-label="Freelance work menu">
              <h3>{user.name || "My freelance work"}</h3>

              <div className={`fwp-group ${inWork ? "is-open" : ""}`}>
                <NavButton
                  Icon={Briefcase}
                  active={inWork}
                  onClick={() => setView(inWork ? view : isVendor ? "posted" : "assigned")}
                >
                  My Freelance Work
                </NavButton>
                <div className="fwp-sub">
                  {isVendor && (
                    <NavButton sub Icon={Send} active={view === "posted"} onClick={() => setView("posted")}>
                      Posted by me
                    </NavButton>
                  )}
                  <NavButton sub Icon={Inbox} active={view === "assigned"} onClick={() => setView("assigned")}>
                    Assigned to me
                  </NavButton>
                </div>
              </div>

              {isVendor && (
                <NavButton Icon={FileText} active={view === "proposals"} onClick={() => setView("proposals")}>
                  Proposals for my works
                </NavButton>
              )}
            </nav>
          </aside>

          {/* ---------- Selected page ---------- */}
          <main className="profile-main">
            {inWork && <MyFreelanceWork tab={workTab} />}
            {view === "proposals" && isVendor && <WorkProposals />}
          </main>
        </div>
      </div>
    </div>
  );
};

export default FreelanceWorkPage;