import { STATUS, displayStatus } from "../../utils/freelanceStore";

const StatusBadge = ({ work }) => {
  const key = displayStatus(work);
  const meta = STATUS[key] || STATUS.open;
  return (
    <span className={`fl-status fl-status-${meta.tone}`}>
      <i aria-hidden="true" />
      {meta.label}
    </span>
  );
};

export default StatusBadge;
