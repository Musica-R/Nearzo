import { useEffect } from "react";
import { createPortal } from "react-dom";
import { X, QrCode } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa6";
import { toWhatsAppUrl } from "../../utils/booking";
import { formatINR } from "../../utils/freelancer";
import "./PayQrModal.css";

/**
 * Shown to the vendor (work owner) when they press "Mark as paid" after the work is delivered.
 *   1. Ask the freelancer for their payment QR code on WhatsApp (message is already written)
 *   2. Pay using that QR code
 *   3. Press "I have paid - mark as paid"
 */
const PayQrModal = ({ open, work, freelancer, busy, error, onClose, onConfirm }) => {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === "Escape" && !busy && onClose();
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden"; // page behind the popup does not scroll
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open, busy, onClose]);

  if (!open) return null;

  const name = freelancer?.name || "the freelancer";
  const message =
    `Hello ${freelancer?.name || ""}, I have received the delivery of "${work.title}" on Thozhaa. ` +
    `Please send your payment QR code here on WhatsApp so I can pay ${formatINR(work.amount)}.`;
  const href = toWhatsAppUrl(freelancer?.phone, message);

  return createPortal(
    <div className="pq-backdrop" onClick={() => !busy && onClose()} role="presentation">
      <div
        className="pq-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="pq-title"
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" className="pq-close" onClick={onClose} disabled={busy} aria-label="Close">
          <X size={18} />
        </button>

        <span className="pq-icon">
          <QrCode size={28} />
        </span>
        <h3 id="pq-title">Get the payment QR code</h3>
        <p className="pq-lead">
          The work is delivered. Ask <strong>{name}</strong> to send the payment QR code on WhatsApp, then pay{" "}
          <strong>{formatINR(work.amount)}</strong>.
        </p>

        <ol className="pq-steps">
          <li>
            <span>1</span>
            <div>
              <strong>Ask for the QR code</strong>
              <small>Tap the green button, the message is already written.</small>
            </div>
          </li>
          <li>
            <span>2</span>
            <div>
              <strong>Pay using the QR code</strong>
              <small>Scan it with any UPI app and pay {formatINR(work.amount)}.</small>
            </div>
          </li>
          <li>
            <span>3</span>
            <div>
              <strong>Mark it as paid</strong>
              <small>Come back here and confirm once the payment is done.</small>
            </div>
          </li>
        </ol>

        <a
          className={`pq-wa ${href ? "" : "is-disabled"}`}
          href={href || undefined}
          target="_blank"
          rel="noopener noreferrer"
          aria-disabled={!href}
        >
          <FaWhatsapp size={22} />
          <span>
            <strong>Ask {freelancer?.name || "freelancer"} for payment QR</strong>
            <small>{href ? "Opens WhatsApp" : "Freelancer's WhatsApp number is not available"}</small>
          </span>
        </a>

        {error && (
          <div className="pq-error" role="alert">
            {error}
          </div>
        )}

        <button type="button" className="pq-confirm" onClick={onConfirm} disabled={busy}>
          {busy ? "Saving…" : "I have paid - mark as paid"}
        </button>
        <button type="button" className="pq-cancel" onClick={onClose} disabled={busy}>
          Not yet, close
        </button>
      </div>
    </div>,
    document.body
  );
};

export default PayQrModal;