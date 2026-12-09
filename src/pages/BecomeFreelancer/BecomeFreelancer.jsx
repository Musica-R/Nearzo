import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  GraduationCap,
  User,
  Phone,
  MapPin,
  UploadCloud,
  X,
  CheckCircle2,
  BadgeIndianRupee,
  Briefcase,
  ShieldCheck,
  ArrowLeft,
} from "lucide-react";
import { becomeFreelancer } from "../../api/freelancerApi";
import { updateUser } from "../../redux/slices/authSlice";
import { getTypeList, hasFreelancerType } from "../../utils/role";
import { apiMessage } from "../../utils/freelancer";
import "./BecomeFreelancer.css";

const PERKS = [
  { Icon: Briefcase, title: "Take real work", text: "Posters, websites, reels, writing and more from local businesses." },
  { Icon: BadgeIndianRupee, title: "Earn from your skills", text: "The owner pays for every work you accept and deliver." },
  { Icon: ShieldCheck, title: "Clear, simple flow", text: "Accept, deliver and track each step from your profile." },
];

/**
 * "Update your profile as a freelancer".
 * Opened from the Student Entrepreneur card on the home page by a logged-in
 * customer. Saving adds "Freelancer" to the account's `type` list, after which
 * the Student Entrepreneur pages open for this account.
 */
const BecomeFreelancer = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user = useSelector((s) => s.auth.user);

  const [form, setForm] = useState({
    name: user?.name || "",
    mobile_number: user?.mobile_number || "",
    location: user?.location || "",
  });
  const [image, setImage] = useState(null);
  const [agree, setAgree] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  // already a freelancer -> straight to the works
  if (hasFreelancerType(user)) return <Navigate to="/freelance" replace />;

  const handleChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setFieldErrors({});

    if (form.name.trim().length < 2) return setError("Please enter your full name.");
    if (!/^\d{10}$/.test(form.mobile_number.trim()))
      return setError("Enter a valid 10-digit mobile number so owners can reach you.");
    if (!agree) return setError("Please confirm you want to take freelance work.");

    // keep the types the account already has and add "Freelancer"
    const current = getTypeList(user);
    const types = Array.from(new Set([...(current.length ? current : ["user"]), "Freelancer"]));

    const fd = new FormData();
    fd.append("name", form.name.trim());
    fd.append("mobile_number", form.mobile_number.trim());
    if (form.location.trim()) fd.append("location", form.location.trim());
    types.forEach((t) => fd.append("type[]", t));
    if (image) fd.append("profile_image", image);

    setBusy(true);
    try {
      const res = await becomeFreelancer(fd);
      const body = res.data?.user ?? res.data?.data ?? null;
      // use the server's user when it sends one, otherwise patch the saved user ourselves
      dispatch(
        updateUser({
          name: form.name.trim(),
          mobile_number: form.mobile_number.trim(),
          location: form.location.trim() || user.location,
          ...(body && typeof body === "object" && !Array.isArray(body) ? body : {}),
          type: Array.isArray(body?.type) && body.type.length ? body.type : types,
        })
      );
      navigate("/freelance", { replace: true });
    } catch (err) {
      setFieldErrors(err?.response?.data?.errors || {});
      setError(apiMessage(err, "Could not update your profile. Please try again."));
    } finally {
      setBusy(false);
    }
  };

  const fe = (name) => fieldErrors?.[name]?.[0];

  return (
    <div className="bf-page">
      <div className="bf-wrap">
        <Link to="/" className="bf-back">
          <ArrowLeft size={15} /> Back to home
        </Link>

        <div className="bf-grid">
          {/* ---------- left: why ---------- */}
          <aside className="bf-side">
            <span className="bf-eyebrow">
              <GraduationCap size={14} /> Student Entrepreneur
            </span>
            <h1>Update your profile as a freelancer</h1>
            <p>
              Add a few details and your account can take freelance work. Owners will see you in their freelancer list
              and can assign work to you.
            </p>

            <ul className="bf-perks">
              {PERKS.map(({ Icon, title, text }) => (
                <li key={title}>
                  <span className="bf-perk-icon">
                    <Icon size={18} />
                  </span>
                  <div>
                    <strong>{title}</strong>
                    <span>{text}</span>
                  </div>
                </li>
              ))}
            </ul>
          </aside>

          {/* ---------- right: form ---------- */}
          <form className="bf-card" onSubmit={handleSubmit} noValidate>
            <h2>Your freelancer profile</h2>
            <p className="bf-sub">Signed in as {user?.email}</p>

            <label className="bf-field">
              <span>Full name</span>
              <div className="bf-input">
                <User size={16} />
                <input name="name" value={form.name} onChange={handleChange} placeholder="Your name" required />
              </div>
              {fe("name") && <em className="bf-err">{fe("name")}</em>}
            </label>

            <label className="bf-field">
              <span>Mobile / WhatsApp number</span>
              <div className="bf-input">
                <Phone size={16} />
                <input
                  name="mobile_number"
                  inputMode="numeric"
                  maxLength={10}
                  value={form.mobile_number}
                  onChange={handleChange}
                  placeholder="10-digit number"
                  required
                />
              </div>
              {fe("mobile_number") && <em className="bf-err">{fe("mobile_number")}</em>}
            </label>

            <label className="bf-field">
              <span>
                Location <small>(optional)</small>
              </span>
              <div className="bf-input">
                <MapPin size={16} />
                <input name="location" value={form.location} onChange={handleChange} placeholder="City or area" />
              </div>
            </label>

            <div className="bf-field">
              <span>
                Profile photo <small>(optional, JPG/PNG up to 2 MB)</small>
              </span>
              <label className={`bf-drop ${image ? "has-file" : ""}`}>
                <input
                  type="file"
                  accept="image/png,image/jpeg"
                  onChange={(e) => setImage(e.target.files?.[0] || null)}
                />
                <UploadCloud size={18} />
                <b>{image ? image.name : "Click to upload a photo"}</b>
              </label>
              {image && (
                <button type="button" className="bf-clear" onClick={() => setImage(null)}>
                  <X size={13} /> Remove photo
                </button>
              )}
              {fe("profile_image") && <em className="bf-err">{fe("profile_image")}</em>}
            </div>

            <label className="bf-agree">
              <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
              <span>
                <CheckCircle2 size={15} /> I want to take freelance work as a student entrepreneur
              </span>
            </label>

            {(error || fe("type")) && (
              <div className="bf-alert" role="alert">
                {error || fe("type")}
              </div>
            )}

            <button type="submit" className="bf-submit" disabled={busy}>
              {busy ? "Updating…" : "Update profile & continue"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default BecomeFreelancer;