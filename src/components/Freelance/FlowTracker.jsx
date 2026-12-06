import { Check, X } from "lucide-react";
import { flowStep } from "../../utils/freelanceStore";

const STEPS = [
  { label: "Posted", hint: "Work is live" },
  { label: "Taken", hint: "Freelancer started" },
  { label: "Paid", hint: "Amount held safely" },
  { label: "Delivered", hint: "Files sent" },
  { label: "Finished", hint: "Approved & released" },
];

const FlowTracker = ({ work }) => {
  const step = flowStep(work);
  const cancelled = step === -1;

  return (
    <ol className={`fl-tracker ${cancelled ? "is-cancelled" : ""}`} aria-label="Work progress">
      {STEPS.map((s, i) => {
        const done = !cancelled && i <= step;
        const current = !cancelled && i === step && step < 4;
        return (
          <li key={s.label} className={`${done ? "is-done" : ""} ${current ? "is-current" : ""}`}>
            <span className="fl-tracker-dot">{done ? <Check size={14} strokeWidth={3} /> : i + 1}</span>
            <strong>{s.label}</strong>
            <small>{s.hint}</small>
          </li>
        );
      })}
      {cancelled && (
        <li className="fl-tracker-cancel">
          <span className="fl-tracker-dot">
            <X size={14} strokeWidth={3} />
          </span>
          <strong>Cancelled</strong>
        </li>
      )}
    </ol>
  );
};

export default FlowTracker;
