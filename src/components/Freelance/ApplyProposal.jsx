import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { CheckCircle2, Send, X } from "lucide-react";
import { fetchFreelancerProfiles, submitFreelancerProfile } from "../../api/freelancerApi";
import { apiMessage } from "../../utils/freelancer";
import { buildDescription, isUrl, normalizeProposals } from "../../utils/proposals";
import "./ApplyProposal.css";

const EMPTY = {
  name: "",
  role: "",
  language: "",
  hourly_rate: "",
  description: "",
  linkedin_link: "",
  portfolio_link: "",
  github_link: "",
};

/**
 * "Apply for this work" button + proposal form.
 *   POST /freelancer-profile  { user_id, name, description, role, language, hourly_rate, links... }
 * On load it reads the freelancer's own proposals
 *   GET /freelancer-profiles?user_id=<me>
 * to (1) show "Proposal sent" when they already applied for this work and
 * (2) pre-fill the form with the details of their last proposal.
 */
const ApplyProposal = ({ work, user }) => {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ ...EMPTY, name: user?.name || "" });
  const [mine, setMine] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (!user?.id) return undefined;
    let ignore = false;
    fetchFreelancerProfiles({ user_id: user.id })
      .then((res) => {
        if (ignore) return;
        const list = normalizeProposals(res.data);
        setMine(list);
        const last = list[0];
        if (last) {
          // only fill what is still empty
          setForm((f) => ({
            ...f,
            name: f.name || last.name,
            role: f.role || last.role,
            language: f.language || last.language,
            hourly_rate: f.hourly_rate || (last.rate != null ? String(last.rate) : ""),
            linkedin_link: f.linkedin_link || last.linkedin,
            portfolio_link: f.portfolio_link || last.portfolio,
            github_link: f.github_link || last.github,
          }));
        }
      })
      .catch(() => {
        /* the form still works without pre-fill */
      });
    return () => {
      ignore = true;
    };
  }, [user?.id]);

  const applied = sent || mine.some((p) => p.workId === String(work.id));

  const close = () => {
    if (!busy) setOpen(false);
  };

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === "Escape" && !busy && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, busy]);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError("");

    const name = form.name.trim();
    const role = form.role.trim();
    const note = form.description.trim();
    const rate = String(form.hourly_rate).trim();

    if (!name) return setError("Enter your name.");
    if (!role) return setError("Enter your role, for example Graphic Designer.");
    if (note.length < 20) return setError("Write a short proposal (at least 20 characters) for the owner.");
    if (rate && (!Number.isFinite(Number(rate)) || Number(rate) < 0)) {
      return setError("Hourly rate must be a number, 0 or more.");
    }
    for (const [key, label] of [
      ["linkedin_link", "LinkedIn"],
      ["portfolio_link", "Portfolio"],
      ["github_link", "GitHub"],
    ]) {
      const v = form[key].trim();
      if (v && !isUrl(v)) return setError(`${label} link must start with https://`);
    }

    const payload = {
      user_id: user.id,
      name,
      role,
      description: buildDescription(work, note),
    };
    if (form.language.trim()) payload.language = form.language.trim();
    if (rate) payload.hourly_rate = Number(rate);
    ["linkedin_link", "portfolio_link", "github_link"].forEach((k) => {
      if (form[k].trim()) payload[k] = form[k].trim();
    });

    setBusy(true);
    try {
      await submitFreelancerProfile(payload);
      setSent(true);
    } catch (err) {
      setError(apiMessage(err, "Could not send your proposal. Please try again."));
    } finally {
      setBusy(false);
    }
  };

  const modal = open
    ? createPortal(
        <div className="ap-backdrop" onClick={close} role="presentation">
          <div
            className="ap-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ap-title"
            onClick={(e) => e.stopPropagation()}
          >
            <button type="button" className="ap-close" onClick={close} aria-label="Close">
              <X size={18} />
            </button>

            {sent ? (
              <div className="ap-done">
                <span className="ap-tick">
                  <CheckCircle2 size={32} />
                </span>
                <h3 id="ap-title">Proposal sent</h3>
                <p>
                  The owner of <strong>{work.title}</strong> can now see your proposal on their profile. If they
                  like it, they will assign the work to you.
                </p>
                <button type="button" className="fl-btn fl-btn-primary" onClick={() => setOpen(false)}>
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={submit} noValidate>
                <h3 id="ap-title">Apply for this work</h3>
                <p className="ap-sub">
                  {work.title}
                  {work.company ? ` · ${work.company}` : ""}
                </p>

                <div className="ap-grid">
                  <div className="ap-field">
                    <label htmlFor="ap-name">Your name</label>
                    <input id="ap-name" value={form.name} onChange={set("name")} maxLength={255} />
                  </div>
                  <div className="ap-field">
                    <label htmlFor="ap-role">Your role</label>
                    <input
                      id="ap-role"
                      value={form.role}
                      onChange={set("role")}
                      maxLength={255}
                      placeholder="Graphic Designer"
                    />
                  </div>
                  <div className="ap-field">
                    <label htmlFor="ap-lang">
                      Languages <em>(optional)</em>
                    </label>
                    <input
                      id="ap-lang"
                      value={form.language}
                      onChange={set("language")}
                      maxLength={255}
                      placeholder="Tamil, English"
                    />
                  </div>
                  <div className="ap-field">
                    <label htmlFor="ap-rate">
                      Hourly rate in ₹ <em>(optional)</em>
                    </label>
                    <input
                      id="ap-rate"
                      type="number"
                      min="0"
                      inputMode="decimal"
                      value={form.hourly_rate}
                      onChange={set("hourly_rate")}
                      placeholder="500"
                    />
                  </div>

                  <div className="ap-field is-full">
                    <label htmlFor="ap-note">Your proposal</label>
                    <textarea
                      id="ap-note"
                      value={form.description}
                      onChange={set("description")}
                      placeholder="Why are you a good fit? What will you deliver and how soon?"
                    />
                  </div>

                  <div className="ap-field is-full">
                    <label htmlFor="ap-portfolio">
                      Portfolio link <em>(optional)</em>
                    </label>
                    <input
                      id="ap-portfolio"
                      type="url"
                      value={form.portfolio_link}
                      onChange={set("portfolio_link")}
                      maxLength={255}
                      placeholder="https://"
                    />
                  </div>
                  <div className="ap-field">
                    <label htmlFor="ap-linkedin">
                      LinkedIn <em>(optional)</em>
                    </label>
                    <input
                      id="ap-linkedin"
                      type="url"
                      value={form.linkedin_link}
                      onChange={set("linkedin_link")}
                      maxLength={255}
                      placeholder="https://"
                    />
                  </div>
                  <div className="ap-field">
                    <label htmlFor="ap-github">
                      GitHub <em>(optional)</em>
                    </label>
                    <input
                      id="ap-github"
                      type="url"
                      value={form.github_link}
                      onChange={set("github_link")}
                      maxLength={255}
                      placeholder="https://"
                    />
                  </div>
                </div>

                {error && (
                  <div className="fl-alert" role="alert">
                    {error}
                  </div>
                )}

                <div className="ap-actions">
                  <button type="button" className="fl-btn fl-btn-outline" onClick={close} disabled={busy}>
                    Cancel
                  </button>
                  <button type="submit" className="fl-btn fl-btn-primary" disabled={busy}>
                    <Send size={16} /> {busy ? "Sending…" : "Send proposal"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>,
        document.body
      )
    : null;

  return (
    <>
      {applied ? (
        <button type="button" className="fl-btn fl-btn-outline fl-btn-block" disabled>
          <CheckCircle2 size={17} /> Proposal sent
        </button>
      ) : (
        <button type="button" className="fl-btn fl-btn-primary fl-btn-block" onClick={() => setOpen(true)}>
          <Send size={17} /> Apply for this work
        </button>
      )}
      {modal}
    </>
  );
};

export default ApplyProposal;