import { ChevronLeft, ChevronRight } from "lucide-react";
import "./FreelancerList.css";

const Pagination = ({ page, pages, onChange, target }) => {
  if (pages < 2) return null;
  const go = (n) => {
    onChange(n);
    document.querySelector(`#${target} .fp-results`)?.scrollTo(0, 0);
    document.getElementById(target)?.scrollIntoView({ behavior: "smooth" });
  };
  return (
    <nav className="pg" aria-label="Pages">
      <button type="button" aria-label="Previous page" disabled={page === 1} onClick={() => go(page - 1)}>
        <ChevronLeft size={16} />
      </button>
      {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
        <button type="button" key={n} className={n === page ? "is-active" : ""} aria-current={n === page ? "page" : undefined} onClick={() => go(n)}>
          {n}
        </button>
      ))}
      <button type="button" aria-label="Next page" disabled={page === pages} onClick={() => go(page + 1)}>
        <ChevronRight size={16} />
      </button>
    </nav>
  );
};

export default Pagination;