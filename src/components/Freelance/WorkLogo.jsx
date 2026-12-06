import { companyLogos, onImgError } from "../../assets/freelance";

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
 * Company logo for a work. Seed companies have a drawn logo; works posted by
 * real users get a clean monogram so every card still has a logo.
 */
const WorkLogo = ({ work, size = 44 }) => {
  const src = work.logoKey ? companyLogos[work.logoKey] : null;
  const name = work.brand || work.owner?.name || "";
  const style = { width: size, height: size, fontSize: size * 0.38 };

  if (src) {
    return <img className="fl-logo" src={src} alt={name} style={style} onError={onImgError} />;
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
