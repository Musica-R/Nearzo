import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useDispatch } from "react-redux";
import * as Icons from "lucide-react";
import { ShieldCheck, Zap, Lock, Headphones } from "lucide-react";
import Hero from "../../components/Hero/Hero";
// import HowItWorks from "../../components/HowItWorks/HowItWorks";
import SectionHeader from "../../components/SectionHeader/SectionHeader";
import LocationBar from "../../components/LocationBar/LocationBar";
import ServiceCard from "../../components/ServiceCard/ServiceCard";
import VendorCard from "../../components/VendorCard/VendorCard";
import JobCard from "../../components/JobCard/JobCard";
import WorkCard from "../../components/Freelance/WorkCard";
import useFreelanceWorks from "../../hooks/useFreelance";
import { freelanceTile } from "../../assets/freelance";
import { getCategories } from "../../redux/slices/categorySlice";
import {
  fetchAllCategories,
  fetchNearStalls,
  searchNearStalls,
  fetchVendors,
  searchVendors,
  fetchJobs,
  hasLocationFilter,
  normalizeProvider,
  normalizeJob,
  mapApiCategory,
  groupCategoriesByGroup,
  interleaveCategories,
} from "../../api/lokalApi";
import "./Home.css";




const GROUP_ORDER = [
  "home-services",
  "learning-training",
  "sports-fitness",
  "nearby-shop",
  "career-opportunities",
  "student-entrepreneur",
];


const GROUP_META = {
  "home-services": {
    title: "Home Services",
    tagline: "Trusted help for everyday home needs",
    icon: "Home",
    tint: "#F1EAFB",
    iconColor: "#7C3AED",
    image: "/assets/ser.webp",
    to: "/vendors",
  },
  "learning-training": {
    title: "Learning & Training",
    tagline: "Skill up with expert-led classes nearby",
    icon: "GraduationCap",
    tint: "#FDEBD8",
    iconColor: "#E07B1D",
    image: "/assets/learn.webp",
    to: "/act",
  },
  "sports-fitness": {
    title: "Sports & Fitness",
    tagline: "Stay active with trainers & studios near you",
    icon: "Dumbbell",
    tint: "#DDF2E4",
    iconColor: "#1AA260",
    image: "/assets/gyms.webp",
    to: "/act",
  },
  "nearby-shop": {
    title: "Nearby Shop",
    tagline: "Stalls and shops just around the corner",
    icon: "Store",
    tint: "#DCEBFB",
    iconColor: "#2E7FE0",
    image: "/assets/near.webp",
    to: "/nearby-stall",
  },
  "career-opportunities": {
    title: "Career Opportunities",
    tagline: "Explore jobs, internships and career opportunities near you",
    icon: "Briefcase",
    tint: "#EDE7FB",
    iconColor: "#6D28D9",
    image: "/assets/job.webp",
    to: "/careers",
  },
  "student-entrepreneur": {
    title: "Student Entrepreneur",
    tagline: "Post your work or take freelance work and earn",
    icon: "GraduationCap",
    tint: "#FFF1E6",
    iconColor: "#E85A2A",
    image: freelanceTile,
    to: "/freelance",
  },
};

const exclusiveOffers = [
  {
    code: "CLEAN20",
    badge: "20% OFF",
    badgeBg: "#F1EAFB",
    badgeColor: "#5B21B6",
    title: "Home Cleaning Services",
    description: "On all home cleaning bookings",
    image: "/assets/home.webp",
  },
  {
    code: "FIT15",
    badge: "UP TO 15% OFF",
    badgeBg: "#FDEBD8",
    badgeColor: "#B9631A",
    title: "Fitness Sessions",
    description: "Get up to 15% off on personal training",
    image: "/assets/fit.webp",
  },
  {
    code: "FIRST10",
    badge: "10% OFF",
    badgeBg: "#DDF2E4",
    badgeColor: "#217A46",
    title: "First Order Offer",
    description: "On your first booking with us",
    image: "/assets/offer.webp",
  },
];

const trustBadges = [
  { Icon: ShieldCheck, title: "Verified Professionals", description: "All service providers are background verified" },
  { Icon: Zap, title: "Instant Booking", description: "Book services in just a few taps" },
  { Icon: Lock, title: "Trusted Professionals", description: "Find reliable professionals for your needs" },
  { Icon: Headphones, title: "24/7 Support", description: "We're here to help you anytime" },
];

// Quick "why choose us" stats that fill the leftover space under the Hero,
// left of the Top Categories column.
const heroHighlightStats = [
  { value: "10,000+", label: "Happy Customers" },
  { value: "500+", label: "Verified Vendors" },
  { value: "6", label: "Service Categories" },
  { value: "4.8★", label: "Average Rating" },
];

// nearby-shop has no category endpoint — its homepage content comes from
// the live near-stalls-all feed (see "Near You" below) instead.
const SERVICE_GROUPS = GROUP_ORDER.filter(
  (g) => g !== "nearby-shop" && g !== "career-opportunities" && g !== "student-entrepreneur"
);

// How far each arrow-click scrolls the row, in px.
const SCROLL_STEP = 640;

const Home = () => {
  const dispatch = useDispatch();

  const [categoriesByGroup, setCategoriesByGroup] = useState({});
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoriesError, setCategoriesError] = useState(null);

  const [nearStalls, setNearStalls] = useState([]);
  const [stallsLoading, setStallsLoading] = useState(true);

  const [topVendors, setTopVendors] = useState([]);
  const [vendorsLoading, setVendorsLoading] = useState(true);

  // Latest Job Openings — live from /jobs, capped to 6.
  const [latestJobs, setLatestJobs] = useState([]);
  const [jobsLoading, setJobsLoading] = useState(true);

  // Student Entrepreneur - newest open works (static store, see utils/freelanceStore.js)
  const freelanceWorks = useFreelanceWorks();
  const latestWorks = useMemo(
    () => freelanceWorks.filter((w) => w.status === "open").slice(0, 3),
    [freelanceWorks]
  );

  // Location filter (city / current location / radius) from the LocationBar.
  // Near You, Top Rated Providers and Latest Jobs all follow it.
  const [location, setLocation] = useState(null);
  const resultsRef = useRef(null);

  // Primitive copies of the filter so effects re-run only on a REAL change
  // (LocationBar hands back a new object on mount).
  const cityId = location?.cityId ?? null;
  const latitude = location?.latitude ?? null;
  const longitude = location?.longitude ?? null;
  const radius = location?.radius ?? null;
  const filterActive = hasLocationFilter({ cityId, latitude, longitude });

  const scrollToResults = () => {
    resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  // One scroll ref per group, so each row's arrows scroll only that row.
  const scrollRefs = useRef({});
  const getScrollRef = (groupId) => {
    if (!scrollRefs.current[groupId]) {
      scrollRefs.current[groupId] = { current: null };
    }
    return scrollRefs.current[groupId];
  };
  const scrollGroup = (groupId, direction) => {
    const el = scrollRefs.current[groupId]?.current;
    if (!el) return;
    el.scrollBy({ left: direction * SCROLL_STEP, behavior: "smooth" });
  };

  useEffect(() => {
    dispatch(getCategories());
  }, [dispatch]);

  // Explore Popular Categories + per-group listings — both live from
  // get_Categories_bytype via fetchAllCategories. No static file involved.
  useEffect(() => {
    let ignore = false;
    setCategoriesLoading(true);
    setCategoriesError(null);

    fetchAllCategories()
      .then((data) => {
        if (ignore) return;
        setCategoriesByGroup(groupCategoriesByGroup(data.map(mapApiCategory)));
      })
      .catch((err) => {
        if (ignore) return;
        setCategoriesError(err.message || "Failed to load categories");
      })
      .finally(() => {
        if (!ignore) setCategoriesLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, []);

  // Near You — live from /near-stalls-all, capped to 6 results.
  useEffect(() => {
    let ignore = false;
    setStallsLoading(true);

    const fetcher = filterActive ? searchNearStalls : fetchNearStalls;
    fetcher({ cityId, latitude, longitude, radius, perPage: 6 })
      .then((data) => {
        if (ignore) return;
        setNearStalls((data || []).slice(0, 6).map((raw) => normalizeProvider(raw, "stall")));
      })
      .catch(() => {
        if (!ignore) setNearStalls([]);
      })
      .finally(() => {
        if (!ignore) setStallsLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [filterActive, cityId, latitude, longitude, radius]);

  // Top Rated Providers — live from /all-vendors, capped to 4 shown.
  useEffect(() => {
    let ignore = false;
    setVendorsLoading(true);

    const fetcher = filterActive ? searchVendors : fetchVendors;
    fetcher({ cityId, latitude, longitude, radius, perPage: 8 })
      .then((data) => {
        if (ignore) return;
        setTopVendors((data || []).slice(0, 8).map((raw) => normalizeProvider(raw, "vendor")));
      })
      .catch(() => {
        if (!ignore) setTopVendors([]);
      })
      .finally(() => {
        if (!ignore) setVendorsLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [filterActive, cityId, latitude, longitude, radius]);

  // Latest Job Openings — live from /jobs, capped to 6.
  useEffect(() => {
    let ignore = false;
    setJobsLoading(true);

    fetchJobs({ cityId, latitude, longitude, radius, perPage: 6 })
      .then((data) => {
        if (ignore) return;
        setLatestJobs((data || []).slice(0, 6).map(normalizeJob));
      })
      .catch(() => {
        if (!ignore) setLatestJobs([]);
      })
      .finally(() => {
        if (!ignore) setJobsLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [filterActive, cityId, latitude, longitude, radius]);

  // Mixes categories across all 3 groups (round-robin) so the bento grid
  // isn't dominated by whichever type the API returns first.
  const exploreCategories = useMemo(
    () => interleaveCategories(categoriesByGroup, SERVICE_GROUPS, 11),
    [categoriesByGroup]
  );

  return (
    <div className="lk-home">
      {/* ---------- Location filter (top of home) ---------- */}


      {/* ---------- Hero + Top Categories ---------- */}
      <div className="lk-hero-row">
        <div className="lk-container lk-hero-grid">
          <div className="lk-hero-left">
            <Hero />

            <div className="lk-home-location">
              <div className="lk-container">
                <LocationBar onChange={setLocation} onSearch={scrollToResults} />
              </div>
            </div>

            {/* Fills the leftover space under the Hero so it lines up with
                the taller Top Categories column on the right. */}
            <div className="lk-hero-highlights">
              <div className="lk-hero-highlights-text">
                <h4>Why Choose Thozhaa?</h4>
                {/* <p>
                  Your trusted platform for finding verified professionals across home services, learning, fitness, sports, jobs,
                  and local services. Discover the right professionals near you, explore their services — all in one place.

                </p> */}
              </div>
              <div className="lk-hero-highlights-stats">
                {heroHighlightStats.map((stat) => (
                  <div className="lk-hero-stat" key={stat.label}>
                    <strong>{stat.value}</strong>
                    <span>{stat.label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <aside className="lk-top-categories">
            <div className="lk-section-header-inline">
              <h4>Top Categories</h4>
              <Link to="/vendors" className="lk-view-all-link" style={{ cursor: "pointer" }}>
                View all <Icons.ArrowRight size={15} />
              </Link>
            </div>

            <div className="lk-top-category-grid">
              {GROUP_ORDER.map((groupId) => {
                const meta = GROUP_META[groupId];
                const Icon = Icons[meta.icon] || Icons.Grid;
                return (
                  <Link
                    key={groupId}
                    to={meta.to}
                    className="lk-top-category-tile"
                    style={{ background: meta.tint, cursor: "pointer" }}
                  >
                    <div className="lk-top-category-tile-body">
                      <span className="lk-top-category-tile-icon" style={{ color: meta.iconColor }}>
                        <Icon size={17} />
                      </span>
                      <h5>{meta.title}</h5>
                      <p>{meta.tagline}</p>
                    </div>
                    <div
                      className="lk-top-category-tile-media"
                      style={{ backgroundImage: meta.image ? `url(${meta.image})` : undefined }}
                    />
                  </Link>
                );
              })}
            </div>
          </aside>
        </div>
      </div>

      {/* ---------- Exclusive Offers ---------- */}
      <section className="lk-section-tight">
        <div className="lk-container">
          <div className="lk-section-header-inline">
            <h3>Exclusive Offers For You</h3>
            <Link to="/vendors" className="lk-view-all-link" style={{ cursor: "pointer" }}>
              View all <Icons.ArrowRight size={15} />
            </Link>
          </div>

          <div className="lk-offers-row">
            <button className="lk-offers-nav" aria-label="Previous offers" type="button">
              <Icons.ChevronLeft size={18} />
            </button>

            <div className="lk-offers-grid">
              {exclusiveOffers.map((offer) => (
                <div key={offer.code} className="lk-offer-card">
                  <div
                    className="lk-offer-card-media"
                    style={{ backgroundImage: offer.image ? `url(${offer.image})` : undefined }}
                  >
                    <span className="lk-offer-card-badge" style={{ background: offer.badgeBg, color: offer.badgeColor }}>
                      {offer.badge}
                    </span>
                  </div>
                  <div className="lk-offer-card-body">
                    <h5>{offer.title}</h5>
                    <p>{offer.description}</p>
                    {/* <span className="lk-offer-card-code">Code: {offer.code}</span> */}
                  </div>
                </div>
              ))}
            </div>

            <button className="lk-offers-nav" aria-label="Next offers" type="button">
              <Icons.ChevronRight size={18} />
            </button>

            <div className="lk-mega-deal-panel">
              <div className="lk-mega-deal-content">
              </div>
              <img src="/assets/mega1.webp" alt="Plumbing professional" className="lk-mega-deal-image" />
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Trust badges ---------- */}
      <section className="lk-section-tight">
        <div className="lk-container lk-trust-badges-row">
          {trustBadges.map(({ Icon, title, description }) => (
            <div className="lk-trust-badge" key={title}>
              <span className="lk-trust-badge-icon">
                <Icon size={20} />
              </span>
              <div>
                <strong>{title}</strong>
                <span>{description}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ---------- Per-group service listings — live API data, horizontally scrollable, shows ALL items ---------- */}
      {SERVICE_GROUPS.map((groupId) => {
        const meta = GROUP_META[groupId];
        const items = categoriesByGroup[groupId] || [];
        if (!categoriesLoading && items.length === 0) return null;

        const scrollRef = getScrollRef(groupId);

        return (
          <section className="lk-section" key={groupId}>
            <div className="lk-container">
              <SectionHeader title={meta.title} subtitle={meta.tagline} linkTo={meta.to} />

              <div className="lk-service-scroll-row">
                <button
                  className="lk-service-scroll-nav lk-service-scroll-nav-left"
                  aria-label={`Scroll ${meta.title} left`}
                  type="button"
                  onClick={() => scrollGroup(groupId, -1)}
                >
                  <Icons.ChevronLeft size={18} />
                </button>

                <div className="lk-service-grid-scroll" ref={(el) => (scrollRef.current = el)}>
                  {categoriesLoading
                    ? Array.from({ length: 6 }).map((_, i) => (
                      <div key={i} className="lk-service-skeleton" aria-hidden="true" />
                    ))
                    : items.map((item) => <ServiceCard key={item.id} item={item} />)}
                </div>

                <button
                  className="lk-service-scroll-nav lk-service-scroll-nav-right"
                  aria-label={`Scroll ${meta.title} right`}
                  type="button"
                  onClick={() => scrollGroup(groupId, 1)}
                >
                  <Icons.ChevronRight size={18} />
                </button>
              </div>
            </div>
          </section>
        );
      })}

      {/* <HowItWorks /> */}

      {/* ---------- Near You — live from /near-stalls-all, capped at 6 (unchanged) ---------- */}
      <div ref={resultsRef} className="lk-home-results-anchor" />
      {!stallsLoading && (nearStalls.length > 0 || filterActive) && (
        <section className="lk-section">
          <div className="lk-container">
            <SectionHeader
              eyebrow="Nearby"
              title="Near You"
              subtitle="Stalls and shops close to your location."
              linkTo="/nearby-stall"
            />
            {nearStalls.length === 0 ? (
              <p className="lk-home-empty">No stalls or shops found for this location. Try a bigger radius.</p>
            ) : (
              <div className="lk-vendor-grid">
                {nearStalls.map((stall) => (
                  <VendorCard key={stall.id} vendor={stall} />
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* ---------- Latest Job Openings — live from /jobs, capped at 6 ---------- */}
      {(jobsLoading || latestJobs.length > 0 || filterActive) && (
        <section className="lk-section">
          <div className="lk-container">
            <SectionHeader
              eyebrow="Careers"
              title="Latest Job Openings"
              subtitle="Fresh opportunities from companies near you."
              linkTo="/careers"
            />
            {!jobsLoading && latestJobs.length === 0 ? (
              <p className="lk-home-empty">No job openings found for this location.</p>
            ) : (
              <div className="lk-job-grid">
                {jobsLoading
                  ? Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} className="lk-service-skeleton" aria-hidden="true" />
                  ))
                  : latestJobs.map((job) => <JobCard key={job.id} job={job} />)}
              </div>
            )}
          </div>
        </section>
      )}

      {/* ---------- Student Entrepreneur - newest open freelance works ---------- */}
      <section className="lk-section">
        <div className="lk-container">
          <SectionHeader
            eyebrow="Student Entrepreneur"
            title="Freelance Work Near You"
            subtitle="Post a work or take one. Updates and payments run on WhatsApp."
            linkTo="/freelance"
          />
          {latestWorks.length === 0 ? (
            <p className="lk-home-empty">No open works right now. Be the first to post one.</p>
          ) : (
            <div className="fl-grid">
              {latestWorks.map((work) => (
                <WorkCard key={work.id} work={work} />
              ))}
            </div>
          )}
          <div className="fl-home-cta" style={{ marginTop: 18 }}>
            <Link to="/freelance/post" className="lk-btn lk-btn-primary">
              Post a work
            </Link>
            <Link to="/freelance" className="lk-btn" style={{ background: "#fff", color: "#14213D", border: "1px solid #E3E7EF" }}>
              Browse all works
            </Link>
          </div>
        </div>
      </section>

      {/* ---------- Top Rated Providers — live from /all-vendors (unchanged) ---------- */}
      <section className="lk-section">
        <div className="lk-container">
          <SectionHeader
            eyebrow="Handpicked"
            title="Top Rated Providers"
            subtitle="Loved and reviewed by people in your area."
            linkTo="/service"
          />
          {!vendorsLoading && topVendors.length === 0 ? (
            <p className="lk-home-empty">No providers found for this location. Try a bigger radius.</p>
          ) : (
            <div className="lk-vendor-grid">
              {vendorsLoading
                ? Array.from({ length: 4 }).map((_, i) => <div key={i} className="lk-service-skeleton" aria-hidden="true" />)
                : topVendors.slice(0, 4).map((vendor) => <VendorCard key={vendor.id} vendor={vendor} />)}
            </div>
          )}
        </div>
      </section>

    </div>
  );
};

export default Home;