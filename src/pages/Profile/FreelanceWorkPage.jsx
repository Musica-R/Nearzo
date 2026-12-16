import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { updateProfile } from "../../api/freelancerApi";
import { apiMessage } from "../../utils/freelancer";
import { hasFreelancerType } from "../../utils/role";
import MyFreelanceWork from "../../components/MyFreelanceWork/MyFreelanceWork";
import WorkProposals from "../../components/MyFreelanceWork/WorkProposals";
import "../../components/Freelance/Freelance.css";
import "../../components/Freelance/WorkFollowUp.css";
import "./Profile.css";

const FIELDS = [
  ["mobile_number", "Mobile number", "tel", 20],
  ["location", "Location", "text", 255],
  ["linkedin_link", "LinkedIn link", "url", 255],
  ["portfolio_link", "Portfolio link", "url", 255],
  ["github_link", "GitHub link", "url", 255],
];

const ProfileForm = ({ user }) => {
  const dispatch = useDispatch();
  const [form, setForm] = useState(() => Object.fromEntries(FIELDS.map(([k]) => [k, user[k] || ""])));
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    try {
      await updateProfile({ user_id: user.id, ...form });
      dispatch({ type: "auth/updateUser", payload: form });
      setMsg("Profile saved.");
    } catch (err) {
      setMsg(apiMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const incomplete = !user.portfolio_link && !user.linkedin_link && !user.github_link;

  return (
    <section className="profile-card">
      <h3>Your skill profile</h3>
      {incomplete && <p>Add your work links so vendors can see your skills.</p>}
      <form className="fw-form" onSubmit={save}>
        {FIELDS.map(([name, label, type, max]) => (
          <label key={name}>
            {label}
            <input type={type} maxLength={max} value={form[name]} onChange={(e) => setForm({ ...form, [name]: e.target.value })} />
          </label>
        ))}
        <button className="fl-btn fl-btn-primary" disabled={busy}>{busy ? "Saving…" : "Save profile"}</button>
        {msg && <p role="status">{msg}</p>}
      </form>
    </section>
  );
};

const FreelanceWorkPage = () => {
  const user = useSelector((s) => s.auth.user);
  if (!user) return <Navigate to="/login" replace />;
  if (!hasFreelancerType(user)) return <Navigate to="/freelancer-profile" replace />;
  return (
    <div className="section profile-page">
      <div className="container">
        <p><Link to="/profile">Back to profile</Link></p>
        <ProfileForm user={user} />
        <MyFreelanceWork />
        <WorkProposals />
      </div>
    </div>
  );
};

export default FreelanceWorkPage;
