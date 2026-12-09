import { Check } from "lucide-react";
import { progressSteps } from "../../utils/freelancer";

/** Posted > Assigned > Taken > Paid > Delivered > Finished (each step follows its own flag). */
const FlowTracker = ({ work }) => {
  const steps = progressSteps(work);
  const currentIndex = steps.findIndex((s) => !s.done);

  return (
    <ol className="fl-tracker fl-tracker-6" aria-label="Work progress">
      {steps.map((s, i) => (
        <li
          key={s.label}
          className={`${s.done ? "is-done" : ""} ${i === currentIndex ? "is-current" : ""}`}
        >
          <span className="fl-tracker-dot">{s.done ? <Check size={14} strokeWidth={3} /> : i + 1}</span>
          <strong>{s.label}</strong>
          <small>{s.hint}</small>
        </li>
      ))}
    </ol>
  );
};

export default FlowTracker;
