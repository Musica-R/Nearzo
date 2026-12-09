import { onImgError } from "../../assets/freelance";

const GRADIENTS = [
  ["#14213D", "#FF6B35"],
  ["#0F766E", "#34D399"],
  ["#4C1D95", "#A78BFA"],
  ["#9A3412", "#FB923C"],
  ["#1E3A8A", "#38BDF8"],
];

const hash = (s = "") => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

const initials = (s = "") =>
  s.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "T";

/**
 * Logo of a work: the uploaded image (profile_image) when there is one,
 * otherwise a clean monogram of the company / work name.
 */
const WorkLogo = ({ work, size = 44 }) => {
  const name = work.company || work.ownerName || work.title || "";
  const style = { width: size, height: size, fontSize: size * 0.38 };

  if (work.image) {
    return <img className="fl-logo" src={work.image} alt={name} style={style} onError={onImgError} />;
  }
  const [a, b] = GRADIENTS[hash(name) % GRADIENTS.length];
  return (
    <span
      className="fl-logo fl-logo-mono"
      style={{ ...style, background: `linear-gradient(135deg, ${a}, ${b})` }}
      aria-label={name}
    >
      {initials(name)}
    </span>
  );
};

export default WorkLogo;
