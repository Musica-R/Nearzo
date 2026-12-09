import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { Mail, Lock, LogIn, Eye, EyeOff, Check } from "lucide-react";
import { login, resendOtp, clearAuthError } from "../../redux/slices/authSlice";
import { getRoleChoice } from "../../utils/role";
import "./AuthPro.css";

const VISUAL_IMG =
  "https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=900&q=80&auto=format&fit=crop";

const PERKS = ["Verified local professionals", "Book in just a few taps", "Track every booking and work in one place"];

const Login = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const routeLocation = useLocation();
  const { loading, error, user } = useSelector((s) => s.auth);
  const [form, setForm] = useState({ email: "", password: "" });
  const [showPw, setShowPw] = useState(false);

  // Set by the role popup (vendor), by RequireAuth, or by the home page cards:
  // where to go after login
  const redirectTo = routeLocation.state?.redirectTo || null;

  useEffect(() => {
    dispatch(clearAuthError());
  }, [dispatch]);

  // After a successful login:
  //   came from a protected page / card (redirectTo) -> back to it, any account
  //   vendor account from the vendor flow            -> /become-vendor?type=...
  //   everyone else                                  -> /profile
  useEffect(() => {
    if (!user) return;

    if (redirectTo) {
      navigate(redirectTo, { replace: true });
      return;
    }

    const choice = getRoleChoice();
    if (choice?.role === "vendor" && user.role === "vendor") {
      navigate(choice.type ? `/become-vendor?type=${encodeURIComponent(choice.type)}` : "/become-vendor", {
        replace: true,
      });
    } else {
      navigate("/profile", { replace: true });
    }
  }, [user, redirectTo, navigate]);

  const handleChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await dispatch(login(form)).unwrap();
      // success: the `user` effect above redirects
    } catch (err) {
      const isInactive = err?.status === 403 && /inactive/i.test(err?.message || "");

      if (isInactive) {
        // Account not verified yet: send a fresh OTP (ignore failure,
        // the user can still hit "Resend" on the verify page) and redirect.
        dispatch(resendOtp({ email: form.email }));
        dispatch(clearAuthError());
        navigate("/verify-otp", { state: { email: form.email } });
      }
      // other errors are shown via the `error` from the store
    }
  };

  return (
    <div className="ap-page">
      <div className="ap-shell">
        <aside className="ap-visual">
          <img src={VISUAL_IMG} alt="" />
          <div className="ap-visual-inner">
            <span className="ap-brand">
              <i>T</i> Thozhaa
            </span>
            <div>
              <h2>Welcome back to Thozhaa</h2>
              <p>Book trusted local help, post work and track everything in a few taps.</p>
              <ul className="ap-perks">
                {PERKS.map((p) => (
                  <li key={p}>
                    <span className="ap-tick" aria-hidden="true">
                      <Check size={12} strokeWidth={3} />
                    </span>
                    {p}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </aside>

        <form className="ap-card" onSubmit={handleSubmit}>
          <header className="ap-head">
            <span className="ap-eyebrow">
              <LogIn size={13} /> Login
            </span>
            <h1>Sign in to your account</h1>
            <p className="ap-sub">
              {redirectTo
                ? "Sign in to continue where you left off."
                : "Access bookings, offers and your saved providers."}
            </p>
          </header>

          <label className="ap-field">
            <span className="ap-label">Email</span>
            <div className="ap-input">
              <Mail size={16} />
              <input
                type="email"
                name="email"
                required
                autoComplete="email"
                value={form.email}
                onChange={handleChange}
                placeholder="you@example.com"
              />
            </div>
          </label>

          <label className="ap-field">
            <span className="ap-label">Password</span>
            <div className="ap-input">
              <Lock size={16} />
              <input
                type={showPw ? "text" : "password"}
                name="password"
                required
                autoComplete="current-password"
                value={form.password}
                onChange={handleChange}
                placeholder="••••••••"
              />
              <button
                type="button"
                className="ap-eye"
                onClick={() => setShowPw((v) => !v)}
                aria-label={showPw ? "Hide password" : "Show password"}
              >
                {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </label>

          {error && (
            <p className="ap-alert" role="alert">
              {error}
            </p>
          )}

          <button type="submit" className="ap-submit" disabled={loading}>
            {loading ? "Signing in..." : "Login"}
          </button>

          <p className="ap-switch">
            New to Thozhaa? <Link to="/register">Create an account</Link>
          </p>
        </form>
      </div>
    </div>
  );
};

export default Login;