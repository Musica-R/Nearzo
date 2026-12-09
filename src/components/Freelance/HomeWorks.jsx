import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import SectionHeader from "../SectionHeader/SectionHeader";
import useFreelanceWorks from "../../hooks/useFreelance";
import { displayStatus } from "../../utils/freelancer";
import { hasFreelancerType } from "../../utils/role";
import WorkCard from "./WorkCard";
import "./Freelance.css";
import "./FreelancerExtras.css";

const Inner = () => {
  const { works, loading, error } = useFreelanceWorks();
  const latest = works.filter((w) => displayStatus(w) === "open").slice(0, 3);

  return (
    <section className="lk-section">
      <div className="lk-container">
        <SectionHeader
          eyebrow="Student Entrepreneur"
          title="Latest Freelance Works"
          subtitle="Works posted by vendors. Open one to see its progress."
          linkTo="/freelance"
        />
        {loading ? (
          <div className="fl-loading">
            <span className="fl-spinner" /> Loading works…
          </div>
        ) : error || latest.length === 0 ? (
          <p className="lk-home-empty">{error || "No open works right now."}</p>
        ) : (
          <div className="fl-grid">
            {latest.map((work) => (
              <WorkCard key={work.id} work={work} />
            ))}
          </div>
        )}
        <div style={{ marginTop: 18 }}>
          <Link to="/freelance" className="lk-btn lk-btn-primary">
            Browse all works
          </Link>
        </div>
      </div>
    </section>
  );
};

/** Home-page section. Renders (and fetches) nothing unless the account has the Freelancer type. */
const HomeWorks = () => {
  const user = useSelector((s) => s.auth.user);
  if (!hasFreelancerType(user)) return null;
  return <Inner />;
};

export default HomeWorks;
