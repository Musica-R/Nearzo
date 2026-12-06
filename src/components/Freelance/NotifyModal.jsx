import { useEffect } from "react";
import { createPortal } from "react-dom";
import { CheckCircle2, X } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa6";
import "./Freelance.css";

/**
 * Shown after every step (taken, paid, delivered, finished, cancelled).
 * Each button opens WhatsApp with the message already written.
 *   notice = { title, text, actions: [{ label, sub, href, primary }] }
 */
const NotifyModal = ({ notice, onClose }) => {
  useEffect(() => {
    if (!notice) return undefined;
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [notice, onClose]);

  if (!notice) return null;

  return createPortal(
    <div className="fl-modal-backdrop" onClick={onClose} role="presentation">
      <div
        className="fl-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="fl-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" className="fl-modal-close" onClick={onClose} aria-label="Close">
          <X size={18} />
        </button>

        <span className="fl-modal-tick">
          <CheckCircle2 size={30} />
        </span>
        <h3 id="fl-modal-title">{notice.title}</h3>
        <p>{notice.text}</p>

        <div className="fl-modal-actions">
          {notice.actions.map((a) => (
            <a
              key={a.label}
              href={a.href || undefined}
              target="_blank"
              rel="noopener noreferrer"
              className={`fl-wa-btn ${a.primary ? "is-primary" : ""} ${a.href ? "" : "is-disabled"}`}
            >
              <FaWhatsapp size={22} />
              <span>
                <strong>{a.label}</strong>
                <small>{a.sub}</small>
              </span>
            </a>
          ))}
        </div>

        <button type="button" className="fl-modal-skip" onClick={onClose}>
          Done
        </button>
      </div>
    </div>,
    document.body
  );
};

export default NotifyModal;
