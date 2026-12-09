import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import {
  FiMenu,
  FiX,
  FiChevronDown,
  FiLogOut,
  FiUser,
  FiArrowRight,
  FiHome,
  FiGrid,
  FiCalendar,
  FiMapPin,
  FiInfo,
  FiPhone,
  FiGlobe,
  FiBriefcase,
  FiAward,
} from "react-icons/fi";

import { HiOutlineOfficeBuilding } from "react-icons/hi";
import {
  FaFacebookF,
  FaInstagram,
  FaWhatsapp,
  FaLinkedinIn,
} from "react-icons/fa6";
import { logout } from "../../redux/slices/authSlice";
import { useEffectiveRole, hasFreelancerType } from "../../utils/role";
import PopupManager from "../popups/PopupManager";
import "./Navbar.css";

const navItems = [
  { label: "Home", to: "/", icon: FiHome },
  { label: "Service", to: "/vendors", icon: FiGrid },
  { label: "Activity", to: "/act", icon: FiCalendar },
  { label: "Nearby Stall", to: "/nearby-stall", icon: FiMapPin },
  { label: "Career Opportunities", to: "/careers", icon: FiBriefcase },
  { label: "Student Entrepreneur", to: "/freelance", icon: FiAward },
];

const socialLinks = [
  { label: "Facebook", href: "https://www.facebook.com/people/Readers-Menu/61563438916723/?rdid=FyqISX8POUA0Tag7&share_url=https%3A%2F%2Fwww.facebook.com%2Fshare%2F1Ltt6HP6Rr%2F", Icon: FaFacebookF },
  { label: "Instagram", href: "https://www.instagram.com/mpeoples_official/", Icon: FaInstagram },
  { label: "WhatsApp", href: "https://wa.me/919487812715", Icon: FaWhatsapp },
  { label: "LinkedIn", href: "https://www.linkedin.com/company/mpeoples-business-solutions-private-limited/", Icon: FaLinkedinIn },
];

const Navbar = () => {
  const [open, setOpen] = useState(false);
  const { user } = useSelector((state) => state.auth);
  const dispatch = useDispatch();

  // "Become Vendor" appears ONLY after the user has registered and logged in
  // with a vendor account. Guests never see it, even if they picked "vendor"
  // in the welcome popup.
  const { role, type } = useEffectiveRole(user);
  const showVendorLink = !!user && role === "vendor";
  const vendorTo = type
    ? `/become-vendor?type=${encodeURIComponent(type)}`
    : "/become-vendor";

  // "Student Entrepreneur" only for accounts whose type array has "Freelancer"
  const showFreelance = !!user && hasFreelancerType(user);
  const visibleNavItems = navItems.filter((item) => item.to !== "/freelance" || showFreelance);

  const closeMenu = () => setOpen(false);
  const toggleMenu = () => setOpen((prev) => !prev);

  return (
    <header className="lk-navbar">
      {/* ---------- Top bar ---------- */}
      <div className="lk-navbar-top">
        <div className="lk-navbar-container lk-navbar-top-inner">
          <div className="lk-navbar-social">
            <span className="lk-navbar-connected-label">Stay Connected:</span>
            {socialLinks.map(({ label, href, Icon }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={label}
                className="lk-social-link"
              >
                <Icon />
              </a>
            ))}
          </div>

          <div className="lk-navbar-top-links">
            {showVendorLink && (
              <>
                <Link to={vendorTo}>Offer Your Services</Link>
                <span className="lk-dot">•</span>
              </>
            )}
            <Link to="/about">About Us</Link>
            <span className="lk-dot">•</span>
            <Link to="/contact">Contact Us</Link>
            <span className="lk-dot">•</span>

            <Link to="/business-portfolio" className="lk-portfolio-btn">
              <FiGlobe size={14} />
              <span className="text">Your Business Portfolio</span>
            </Link>

            <img
              className="lk-navbar-top-badge"
              src="/assets/tam.png"
              alt="TAM"
            />
          </div>
        </div>
      </div>

      {/* ---------- Main bar ---------- */}
      <div className="lk-navbar-container lk-navbar-main">
        <Link to="/" className="lk-navbar-logo" aria-label="Thozhaa - Home">
          <img className="lk-navbar-logo-mark" src="/assets/en.png" alt="Thozhaa" />
        </Link>

        {/* Desktop nav */}
        <nav className="lk-navbar-nav lk-navbar-nav-desktop">
          {visibleNavItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) => (isActive ? "active" : "")}
              >
                <span className="lk-nav-item-inner">
                  <Icon size={16} />
                  {item.label}
                  {item.label === "Service" && <FiChevronDown size={14} />}
                </span>
              </NavLink>
            );
          })}

          {showVendorLink && (
            <NavLink to={vendorTo}>
              <span className="lk-nav-item-inner">
                <HiOutlineOfficeBuilding size={16} />
                Become Vendor
              </span>
            </NavLink>
          )}

          <div className="lk-navbar-account">
            {user ? (
              <div className="lk-navbar-user">
                <Link to="/profile" className="lk-navbar-user-chip">
                  <img
                    src={
                      user.profile_image ||
                      "https://images.unsplash.com/photo-1633332755192-727a05c4013d?w=80&q=80&auto=format&fit=crop"
                    }
                    alt={user.name}
                  />
                  {user.name}
                  <FiChevronDown size={14} />
                </Link>
                <div className="lk-navbar-user-menu">
                  <Link to="/profile">
                    <FiUser size={14} /> My Profile
                  </Link>
                  <button onClick={() => dispatch(logout())}>
                    <FiLogOut size={14} /> Logout
                  </button>
                </div>
              </div>
            ) : (
              <Link to="/login" className="lk-navbar-login-btn">
                <FiArrowRight size={16} />
                Login
              </Link>
            )}
          </div>
        </nav>

        {/* Mobile toggle button */}
        <button
          type="button"
          className="lk-navbar-toggle"
          onClick={toggleMenu}
          aria-label="Toggle menu"
          aria-expanded={open}
        >
          {open ? <FiX size={24} /> : <FiMenu size={24} />}
        </button>
      </div>

      {/* Mobile backdrop */}
      {open && <div className="lk-navbar-backdrop" onClick={closeMenu} />}

      {/* Mobile drawer */}
      <nav className={`lk-navbar-drawer ${open ? "is-open" : ""}`}>
        <div className="lk-drawer-header">
          {user ? (
            <Link to="/profile" className="lk-drawer-user" onClick={closeMenu}>
              <img
                src={
                  user.profile_image ||
                  "https://images.unsplash.com/photo-1633332755192-727a05c4013d?w=80&q=80&auto=format&fit=crop"
                }
                alt={user.name}
              />
              <div>
                <strong>{user.name}</strong>
                <span>View Profile</span>
              </div>
            </Link>
          ) : (
            <Link to="/login" className="lk-drawer-login" onClick={closeMenu}>
              <FiArrowRight size={16} />
              Login / Sign up
            </Link>
          )}
          <button
            type="button"
            className="lk-drawer-close"
            onClick={closeMenu}
            aria-label="Close menu"
          >
            <FiX size={20} />
          </button>
        </div>

        <div className="lk-drawer-links">
          {visibleNavItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) => (isActive ? "active" : "")}
                onClick={closeMenu}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
          {showVendorLink && (
            <NavLink to={vendorTo} onClick={closeMenu}>
              <HiOutlineOfficeBuilding size={18} />
              <span>Become Vendor</span>
            </NavLink>
          )}
          <NavLink to="/about" onClick={closeMenu}>
            <FiInfo size={18} />
            <span>About Us</span>
          </NavLink>
          <NavLink to="/contact" onClick={closeMenu}>
            <FiPhone size={18} />
            <span>Contact Us</span>
          </NavLink>
          <NavLink to="/business-portfolio" onClick={closeMenu}>
            <FiGlobe size={18} />
            <span>Your Business Portfolio</span>
          </NavLink>
        </div>

        {user && (
          <button
            type="button"
            className="lk-drawer-logout"
            onClick={() => {
              dispatch(logout());
              closeMenu();
            }}
          >
            <FiLogOut size={16} /> Logout
          </button>
        )}

        <div className="lk-drawer-social">
          {socialLinks.map(({ label, href, Icon }) => (
            <a
              key={label}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={label}
              className="lk-social-link"
            >
              <Icon />
            </a>
          ))}
        </div>

        <div className="lk-drawer-footer">
          <span>Find trusted help, nearby</span>
        </div>
      </nav>

      {/* Guest: role popup (5s) and login popup (5 min).  Logged in: location popup (10s after login). */}
      <PopupManager />
    </header>
  );
};

export default Navbar;