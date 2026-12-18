import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { Mail, Phone, MapPin, LogOut, Briefcase, Store, ChevronRight, UserCog } from "lucide-react";
import { getUserRole, getUserType, getTypeList, hasFreelancerType } from "../../utils/role";
import { logout } from "../../redux/slices/authSlice";
import MyBookings from "../../components/MyBookings/MyBookings";
// Your existing customer profile page
import UserProfile from "./Profile";
import ProfileDetails from "./ProfileDetails";
import "./Profile.css";

const initialsOf = (name = "") =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

const VendorProfile = ({ user }) => {
  const dispatch = useDispatch();
  const [showUpdate, setShowUpdate] = useState(false); // "Update profile" panel in the right column
  const type = getUserType(user);
  const typeList = getTypeList(user); // e.g. ["Home Services", "Freelancer"]

  const contacts = [
    { key: "email", Icon: Mail, label: "Email", value: user.email },
    { key: "mobile", Icon: Phone, label: "Mobile", value: user.mobile_number },
    { key: "location", Icon: MapPin, label: "Location", value: user.location },
  ].filter((c) => c.value);

  return (
    <div className="section profile-page">
      <div className="container">
        {/* ---------- Header ---------- */}
        <header className="profile-header">
          {user.profile_image ? (
            <img src={user.profile_image} alt={user.name} className="profile-avatar" />
          ) : (
            <div className="profile-avatar profile-avatar-fallback" aria-hidden="true">
              {initialsOf(user.name)}
            </div>
          )}

          <div className="profile-header-text">
            <h1>{user.name}</h1>
            <div className="profile-meta">
              <span className="profile-badge">Vendor</span>
              {typeList.map((t) => (
                <span key={t} className="profile-tag">{t}</span>
              ))}
            </div>
          </div>

          <button
            type="button"
            className="btn btn-outline profile-logout"
            onClick={() => dispatch(logout())}
          >
            <LogOut size={14} /> Logout
          </button>
        </header>

        {/* ---------- Body ---------- */}
        <div className="profile-layout">
          <aside className="profile-side">
            <section className="profile-card">
              <h3>Contact details</h3>
              {contacts.length > 0 ? (
                <ul className="profile-info-list">
                  {contacts.map(({ key, Icon, label, value }) => (
                    <li key={key}>
                      <span className="profile-ico"><Icon size={14} /></span>
                      <span className="profile-info-text">
                        <small>{label}</small>
                        <span>{value}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="profile-empty">No contact details added yet.</p>
              )}
            </section>

            <section className="profile-card">
              <h3>Quick links</h3>
              <div className="profile-links">
                <Link to={type ? `/become-vendor?type=${encodeURIComponent(getTypeList(user).join("|"))}` : "/become-vendor"}>
                  <span className="profile-link-ico"><Store size={15} /></span>
                  <span>Manage my vendor listing</span>
                  <ChevronRight size={16} className="profile-link-go" />
                </Link>
                {hasFreelancerType(user) && (
                  <Link to="/profile/freelance-work">
                    <span className="profile-link-ico"><Briefcase size={15} /></span>
                    <span>Freelance work update</span>
                    <ChevronRight size={16} className="profile-link-go" />
                  </Link>
                )}
                {/* opens the Update profile panel on the right (freelancer: update form | others: switch role) */}
                <a
                  href="#update-profile"
                  className={showUpdate ? "is-active" : ""}
                  aria-expanded={showUpdate}
                  onClick={(e) => {
                    e.preventDefault();
                    setShowUpdate((v) => !v);
                  }}
                >
                  <span className="profile-link-ico"><UserCog size={15} /></span>
                  <span>{hasFreelancerType(user) ? "Update profile" : "Become a freelancer"}</span>
                  <ChevronRight size={16} className="profile-link-go" />
                </a>
                <Link to="/service">
                  <span className="profile-link-ico"><Briefcase size={15} /></span>
                  <span>Browse services</span>
                  <ChevronRight size={16} className="profile-link-go" />
                </Link>
              </div>
            </section>
          </aside>

          <main className="profile-main">
            {showUpdate ? (
              <ProfileDetails user={user} onClose={() => setShowUpdate(false)} />
            ) : (
              <MyBookings userId={user.id} />
            )}
          </main>
        </div>
      </div>
    </div>
  );
};

/** Point your /profile route at this component. */
const ProfileRouter = () => {
  const { user } = useSelector((s) => s.auth);
  if (!user) return <Navigate to="/login" replace />;
  return getUserRole(user) === "vendor" ? <VendorProfile user={user} /> : <UserProfile />;
};

export default ProfileRouter;