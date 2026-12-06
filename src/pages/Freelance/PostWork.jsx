import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { ArrowLeft, Send, ShieldCheck, Lightbulb } from "lucide-react";
import { WORK_CATEGORIES, createWork, formatINR } from "../../utils/freelanceStore";
import "../../components/Freelance/Freelance.css";

const EXAMPLES = [
  {
    label: "Diwali poster · ₹1,000",
    values: {
      title: "Diwali offer poster for my shop",
      category: "design",
      budget: "1000",
      description:
        "Need one eye-catching Diwali poster (A4, print + WhatsApp size). Text: 'Diwali Dhamaka – Flat 20% off'. I will share the logo and photos once you take the work.",
    },
  },
  {
    label: "Jewellery landing page · ₹20,000",
    values: {
      title: "Landing page for a jewellery website",
      category: "web",
      budget: "20000",
      description:
        "One responsive landing page for our jewellery store: hero banner, featured collections, about, testimonials and a WhatsApp enquiry button. Design is ready in Figma.",
    },
  },
];

const todayPlus = (days) => {
  const d = new Date(Date.now() + days * 86400000);
  return d.toISOString().slice(0, 10);
};

const PostWork = () => {
  const navigate = useNavigate();
  const user = useSelector((s) => s.auth.user);

  const [form, setForm] = useState({
    brand: "",
    title: "",
    category: "design",
    description: "",
    budget: "",
    deadline: todayPlus(7),
    phone: user?.mobile_number || "",
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const work = createWork(form, user);
      navigate(`/freelance/${work.id}`, { state: { justPosted: true } });
    } catch (err) {
      setError(err.message || "Couldn't post your work. Please try again.");
      setBusy(false);
    }
  };

  return (
    <div className="fl-page">
      <div className="fl-container fl-page-title">
        <Link to="/freelance" className="fl-back">
          <ArrowLeft size={16} /> Back to works
        </Link>
        <h1>Post a work</h1>
        <p>Tell students what you need. Takes about a minute.</p>
      </div>

      <div className="fl-container fl-form-wrap">
        <form className="fl-panel" onSubmit={submit} noValidate>
          <div className="fl-examples">
            <span>Quick start:</span>
            {EXAMPLES.map((ex) => (
              <button
                key={ex.label}
                type="button"
                className="fl-chip"
                onClick={() => setForm((f) => ({ ...f, ...ex.values }))}
              >
                {ex.label}
              </button>
            ))}
          </div>

          <div className="fl-form-grid">
            <div className="fl-field is-full">
              <label htmlFor="fl-title">Work title</label>
              <input
                id="fl-title"
                value={form.title}
                onChange={set("title")}
                placeholder="e.g. Diwali offer poster for my shop"
                maxLength={90}
              />
            </div>

            <div className="fl-field">
              <label htmlFor="fl-cat">Category</label>
              <select id="fl-cat" value={form.category} onChange={set("category")}>
                {WORK_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="fl-field">
              <label htmlFor="fl-brand">
                Company / shop name <em>(optional)</em>
              </label>
              <input
                id="fl-brand"
                value={form.brand}
                onChange={set("brand")}
                placeholder="e.g. Shine Jewels"
              />
            </div>

            <div className="fl-field is-full">
              <label htmlFor="fl-desc">What exactly do you need?</label>
              <textarea
                id="fl-desc"
                value={form.description}
                onChange={set("description")}
                placeholder="Size, language, style, files you will share, number of revisions…"
              />
              <small>The clearer you are, the faster a student will take it.</small>
            </div>

            <div className="fl-field">
              <label htmlFor="fl-budget">Amount you will pay</label>
              <div className="fl-prefix">
                <span>₹</span>
                <input
                  id="fl-budget"
                  type="number"
                  inputMode="numeric"
                  min="100"
                  value={form.budget}
                  onChange={set("budget")}
                  placeholder="1000"
                />
              </div>
            </div>

            <div className="fl-field">
              <label htmlFor="fl-deadline">Deadline</label>
              <input
                id="fl-deadline"
                type="date"
                min={todayPlus(0)}
                value={form.deadline}
                onChange={set("deadline")}
              />
            </div>

            <div className="fl-field is-full">
              <label htmlFor="fl-phone">Your WhatsApp number</label>
              <input
                id="fl-phone"
                type="tel"
                inputMode="tel"
                value={form.phone}
                onChange={set("phone")}
                placeholder="10-digit mobile number"
              />
              <small>
                Shared with the student only after they take your work. All updates come here.
              </small>
            </div>
          </div>

          {error && <div className="fl-alert" role="alert">{error}</div>}

          <div className="fl-form-actions">
            <Link to="/freelance" className="fl-btn fl-btn-outline">
              Cancel
            </Link>
            <button type="submit" className="fl-btn fl-btn-primary" disabled={busy}>
              <Send size={16} /> Post work
              {Number(form.budget) > 0 ? ` · ${formatINR(form.budget)}` : ""}
            </button>
          </div>
        </form>

        <aside className="fl-stack">
          <section className="fl-panel">
            <h3>
              <ShieldCheck size={18} style={{ verticalAlign: "-3px", color: "#ff6b35" }} /> How your money stays safe
            </h3>
            <ul className="fl-side-list">
              <li>
                <b>1</b>
                <span>
                  <strong>A student takes your work</strong>
                  You get a WhatsApp message with their name.
                </span>
              </li>
              <li>
                <b>2</b>
                <span>
                  <strong>You pay Thozhaa, not the stranger</strong>
                  Send the amount and the screenshot on WhatsApp. It is held safely.
                </span>
              </li>
              <li>
                <b>3</b>
                <span>
                  <strong>You approve, they get paid</strong>
                  The amount is released only after you approve the delivered work.
                </span>
              </li>
            </ul>
          </section>

          <section className="fl-panel">
            <h3>
              <Lightbulb size={18} style={{ verticalAlign: "-3px", color: "#ff6b35" }} /> Tips for a good post
            </h3>
            <ul className="fl-side-list">
              <li>
                <b>•</b>
                <span>Put the real budget. Fair amounts get taken faster.</span>
              </li>
              <li>
                <b>•</b>
                <span>Mention sizes, language and how many changes you allow.</span>
              </li>
              <li>
                <b>•</b>
                <span>Keep your WhatsApp number correct. Every update goes there.</span>
              </li>
            </ul>
          </section>
        </aside>
      </div>
    </div>
  );
};

export default PostWork;
