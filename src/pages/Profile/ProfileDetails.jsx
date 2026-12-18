import { useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import { Globe, Link2, Pencil, UserPlus, X } from "lucide-react";
import api from "../../api/axios";
import { becomeFreelancer, updateProfile } from "../../api/freelancerApi";
import { updateUser } from "../../redux/slices/authSlice";
import { getTypeList, hasFreelancerType } from "../../utils/role";
import "./ProfileDetails.css";

/* ---------- small helpers (kept here so this file needs no other updated file) ---------- */
const apiMessage = (err, fallback) => {
  const data = err?.response?.data;
  const firstFieldError = data?.errors ? Object.values(data.errors)?.[0]?.[0] : null;
  return firstFieldError || data?.message || err?.message || fallback;
};

const isUrl = (v) => {
  try {
    const u = new URL(String(v).trim());
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
};

// GET /user-profile-list?user_id=<me>  ->  { data: { position, mobile_number, location, linkedin_link, ... } }
const readProfile = (body) => {
  const raw = body?.data && !Array.isArray(body.data) ? body.data : body;
  if (!raw || typeof raw !== "object") return null;
  return {
    position: raw.position || "",
    mobile_number: raw.mobile_number || "",
    location: raw.location || "",
    linkedin_link: raw.linkedin_link || "",
    portfolio_link: raw.portfolio_link || "",
    github_link: raw.github_link || "",
    type: raw.type, // account types, e.g. ["Home Services", "Freelancer"]
  };
};

const LINKS = [
  ["linkedin_link", "LinkedIn", Link2],
  ["portfolio_link", "Portfolio", Globe],
  ["github_link", "GitHub", Link2],
];

const Card = ({ title, Icon, onClose, children }) => (
  <section className="profile-card pd-card" id="update-profile">
    <div className="pd-head">
      <h3>
        <Icon size={16} /> {title}
      </h3>
      {onClose && (
        <button type="button" className="pd-close" onClick={onClose} aria-label="Close">
          <X size={16} />
        </button>
      )}
    </div>
    {children}
  </section>
);

/**
 * Opens in the RIGHT column of the profile page when "Update profile" (Quick links) is clicked.
 * onClose = go back to My Bookings.
 *
 *  Freelancer      -> "Update profile" form: position + mobile + location + links
 *                     POST /update-profile { user_id, position (required), mobile_number, location, links }
 *  Everyone else   -> "You need to switch to the Freelancer role" + a one-step switch
 *                     POST /update-profile  type[] = [ ...current types, "Freelancer" ]  (same as sign-up)
 *
 * Saved values come from the API each time. Nothing is stored in localStorage except what the
 * login already keeps (mobile, location, type).
 */
const ProfileDetails = ({ user, onClose }) => {
  const dispatch = useDispatch();

  const [apiType, setApiType] = useState(null); // account types as the API has them
  const [loaded, setLoaded] = useState(false);
  // the saved login may be older than the server: trust either one
  const isFreelancer = hasFreelancerType(user) || hasFreelancerType({ type: apiType });
  const [form, setForm] = useState({
    position: "",
    mobile_number: user.mobile_number || "",
    location: user.location || "",
    linkedin_link: "",
    portfolio_link: "",
    github_link: "",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    let ignore = false;
    api
      .get("/user-profile-list", { params: { user_id: user.id } })
      .then((res) => {
        const p = readProfile(res.data);
        if (ignore || !p) return;
        setApiType(p.type);
        setForm((f) => ({
          position: p.position,
          mobile_number: p.mobile_number || f.mobile_number,
          location: p.location || f.location,
          linkedin_link: p.linkedin_link,
          portfolio_link: p.portfolio_link,
          github_link: p.github_link,
        }));
      })
      .catch(() => {
        /* the form still works without the saved values */
      })
      .finally(() => !ignore && setLoaded(true));
    return () => {
      ignore = true;
    };
  }, [user.id]);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const status = (
    <>
      {error && (
        <p className="pd-error" role="alert">
          {error}
        </p>
      )}
      {msg && (
        <p className="pd-ok" role="status">
          {msg}
        </p>
      )}
    </>
  );

  /* ---------- not a freelancer: switch the role ---------- */
  const switchRole = async (e) => {
    e.preventDefault();
    setError("");
    setMsg("");

    const position = form.position.trim();
    const mobile = String(user.mobile_number || form.mobile_number || "").trim();
    if (!position) return setError("Enter your position, for example Graphic Designer.");
    if (!/^\d{10}$/.test(mobile)) return setError("Enter a valid 10-digit mobile number so owners can reach you.");

    const current = getTypeList(user);
    const types = Array.from(new Set([...(current.length ? current : ["user"]), "Freelancer"]));

    const fd = new FormData();
    fd.append("user_id", user.id);
    fd.append("name", user.name || "");
    fd.append("mobile_number", mobile);
    fd.append("position", position.slice(0, 255));
    if (user.location) fd.append("location", user.location);
    types.forEach((t) => fd.append("type[]", t));

    setBusy(true);
    try {
      const res = await becomeFreelancer(fd);
      const body = res.data?.user ?? res.data?.data ?? null;
      dispatch(
        updateUser({
          mobile_number: mobile,
          ...(body && typeof body === "object" && !Array.isArray(body) ? body : {}),
          type: Array.isArray(body?.type) && body.type.length ? body.type : types,
        })
      );
      setMsg("You are now a Freelancer. Add your links below.");
    } catch (err) {
      setError(apiMessage(err, "Could not switch your role. Please try again."));
    } finally {
      setBusy(false);
    }
  };

  // wait for the first answer so a freelancer never sees "Become a freelancer" for a moment
  if (!isFreelancer && !loaded) return null;

  if (!isFreelancer) {
    return (
      <Card title="Become a freelancer" Icon={UserPlus} onClose={onClose}>
        <p className="pd-note">
          You need to switch to the <strong>Freelancer</strong> role to add your position and work links and to take
          freelance work.
        </p>
        <form className="pd-form" onSubmit={switchRole} noValidate>
          <label>
            Position
            <input value={form.position} onChange={set("position")} maxLength={255} placeholder="Graphic Designer" />
          </label>
          <button className="btn btn-primary pd-btn pd-submit" disabled={busy}>
            {busy ? "Switching…" : "Switch to Freelancer"}
          </button>
          {status}
        </form>
      </Card>
    );
  }

  /* ---------- freelancer: update ---------- */
  const save = async (e) => {
    e.preventDefault();
    setError("");
    setMsg("");

    const position = form.position.trim();
    const mobile = String(form.mobile_number || "").trim();
    if (!position) return setError("Enter your position, for example Graphic Designer.");
    if (mobile && !/^\d{10}$/.test(mobile)) return setError("Mobile number must be 10 digits.");
    for (const [key, label] of LINKS) {
      const v = String(form[key] || "").trim();
      if (v && !isUrl(v)) return setError(`${label} link must start with https://`);
    }

    const payload = {
      user_id: user.id,
      position,
      mobile_number: mobile,
      location: String(form.location || "").trim(),
      linkedin_link: String(form.linkedin_link || "").trim(),
      portfolio_link: String(form.portfolio_link || "").trim(),
      github_link: String(form.github_link || "").trim(),
    };

    setBusy(true);
    try {
      await updateProfile(payload);
      // only what the login already keeps: contact details
      dispatch(updateUser({ mobile_number: mobile, location: payload.location }));
      setMsg("Profile updated.");
    } catch (err) {
      setError(apiMessage(err, "Could not update your profile. Please try again."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card title="Update profile" Icon={Pencil} onClose={onClose}>
      <form className="pd-form" onSubmit={save} noValidate>
        <div className="pd-grid">
          <label className="pd-full">
            Position
            <input value={form.position} onChange={set("position")} maxLength={255} placeholder="Graphic Designer" />
          </label>
          <label>
            Mobile number
            <input type="tel" inputMode="numeric" maxLength={10} value={form.mobile_number} onChange={set("mobile_number")} />
          </label>
          <label>
            Location
            <input value={form.location} onChange={set("location")} maxLength={255} placeholder="City or area" />
          </label>
          {LINKS.map(([key, label]) => (
            <label key={key} className="pd-full">
              {label} link
              <input type="url" value={form[key]} onChange={set(key)} maxLength={255} placeholder="https://" />
            </label>
          ))}
        </div>
        <button className="btn btn-primary pd-btn pd-submit" disabled={busy}>
          {busy ? "Saving…" : "Update profile"}
        </button>
        {status}
      </form>
    </Card>
  );
};

export default ProfileDetails;