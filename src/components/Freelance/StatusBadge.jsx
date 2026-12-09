import { STATUS, displayStatus } from "../../utils/freelancer";

const StatusBadge = ({ work }) => {
  const meta = STATUS[displayStatus(work)] || STATUS.open;
  return (
    <span className={`fl-status fl-status-${meta.tone}`}>
      <i aria-hidden="true" />
      {meta.label}
    </span>
  );
};

export default StatusBadge;
