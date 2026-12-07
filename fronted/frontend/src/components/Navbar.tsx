import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

type IconProps = { size?: number };

const I = {
  Courses: ({ size = 18 }: IconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>
  ),
  Dashboard: ({ size = 18 }: IconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/></svg>
  ),
  Leaderboard: ({ size = 18 }: IconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>
  ),
  Reviews: ({ size = 18 }: IconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/></svg>
  ),
  Flashcards: ({ size = 18 }: IconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="M10 4v4M2 8h20M7 15h4"/></svg>
  ),
  Rooms: ({ size = 18 }: IconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>
  ),
  Notes: ({ size = 18 }: IconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M15.5 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V8.5L15.5 3Z"/><path d="M15 3v6h6"/></svg>
  ),
  Admin: ({ size = 18 }: IconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 1-2.1-.27l-.13-.13a2 2 0 0 0-2.83 0l-.31.31a2 2 0 0 0 0 2.83l.13.13a2 2 0 0 1 .27 2.1l-.09.15a2 2 0 0 1-1.74 1H2a2 2 0 0 0-2 2v.44a2 2 0 0 0 2 2h.18a2 2 0 0 1 1.74 1l.09.15a2 2 0 0 1-.27 2.1l-.13.13a2 2 0 0 0 0 2.83l.31.31a2 2 0 0 0 2.83 0l.13-.13a2 2 0 0 1 2.1-.27l.15.09a2 2 0 0 1 1 1.74V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 1 2.1.27l.13.13a2 2 0 0 0 2.83 0l.31-.31a2 2 0 0 0 0-2.83l-.13-.13a2 2 0 0 1-.27-2.1l.09-.15a2 2 0 0 1 1.74-1H22a2 2 0 0 0 2-2v-.44a2 2 0 0 0-2-2h-.18a2 2 0 0 1-1.74-1l-.09-.15a2 2 0 0 1 .27-2.1l.13-.13a2 2 0 0 0 0-2.83l-.31-.31a2 2 0 0 0-2.83 0l-.13.13a2 2 0 0 1-2.1.27l-.15-.09a2 2 0 0 1-1-1.74V4a2 2 0 0 0-2-2Z"/><circle cx="12" cy="12" r="3"/></svg>
  ),
  Logout: ({ size = 18 }: IconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/></svg>
  ),
  Menu: ({ size = 20 }: IconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="18" y2="18"/></svg>
  ),
  Close: ({ size = 20 }: IconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
  ),
  Chevron: ({ size = 16 }: IconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg>
  ),
};

const navItems = [
  { to: "/", label: "Courses", icon: I.Courses, end: true },
  { to: "/dashboard", label: "Dashboard", icon: I.Dashboard },
  { to: "/leaderboard", label: "Leaderboard", icon: I.Leaderboard },
  { to: "/reviews", label: "Reviews", icon: I.Reviews },
  { to: "/flashcards", label: "Flashcards", icon: I.Flashcards },
  { to: "/study-rooms", label: "Study Rooms", icon: I.Rooms },
  { to: "/notes", label: "Notes", icon: I.Notes },
];

function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [mobileOpen]);

  const handleLogout = () => { logout(); navigate("/login"); };
  const initials = (user?.name || "U").split(" ").filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join("");
  const closeMobile = () => setMobileOpen(false);

  return (
    <header className="app-nav">
      <div className="app-nav-inner">
        <Link to="/" className="app-brand" onClick={closeMobile}>
          <span className="app-brand-mark">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path d="M12 3L20.5 7.5L12 12L3.5 7.5L12 3Z" fill="white" fillOpacity="0.95"/>
              <path d="M6 9.2V13.5C6 13.5 8.2 16.5 12 16.5C15.8 16.5 18 13.5 18 13.5V9.2L12 12.4L6 9.2Z" fill="white" fillOpacity="0.7"/>
              <path d="M20.5 7.5V13" stroke="white" strokeWidth="1.4" strokeLinecap="round"/>
              <circle cx="20.5" cy="14" r="1" fill="white"/>
            </svg>
          </span>
          <span className="app-brand-name">LearnFlow</span>
        </Link>

        <nav className="app-nav-links" aria-label="Primary">
          {navItems.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => `app-nav-link ${isActive ? "app-nav-link-active" : ""}`}>
              <item.icon size={17} />
              <span>{item.label}</span>
            </NavLink>
          ))}
          {user?.role === "admin" && (
            <NavLink to="/admin" className={({ isActive }) => `app-nav-link ${isActive ? "app-nav-link-active" : ""}`}>
              <I.Admin size={17} />
              <span>Admin</span>
            </NavLink>
          )}
        </nav>

        <div className="app-nav-right">
          <div className="app-profile" ref={menuRef}>
            <button type="button" className="app-profile-trigger" onClick={() => setMenuOpen((v) => !v)} aria-haspopup="menu" aria-expanded={menuOpen}>
              <span className="app-avatar">{initials}</span>
              <span className="app-profile-meta">
                <span className="app-profile-name">{user?.name}</span>
                <span className="app-profile-role">{user?.role === "admin" ? "Administrator" : "Student"}</span>
              </span>
              <span className={`app-profile-chevron ${menuOpen ? "open" : ""}`}><I.Chevron /></span>
            </button>
            {menuOpen && (
              <div className="app-profile-menu" role="menu">
                <div className="app-profile-menu-head">
                  <p className="app-profile-menu-name">{user?.name}</p>
                  <p className="app-profile-menu-email">{user?.email}</p>
                </div>
                <button type="button" className="app-profile-menu-item" onClick={() => { setMenuOpen(false); navigate("/dashboard"); }}>
                  <I.Dashboard size={16} />
                  <span>My Dashboard</span>
                </button>
                <button type="button" className="app-profile-menu-item danger" onClick={handleLogout}>
                  <I.Logout size={16} />
                  <span>Sign out</span>
                </button>
              </div>
            )}
          </div>
          <button type="button" className="app-mobile-toggle" onClick={() => setMobileOpen((v) => !v)} aria-label="Toggle menu" aria-expanded={mobileOpen}>
            {mobileOpen ? <I.Close /> : <I.Menu />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="app-mobile-panel">
          <nav className="app-mobile-links" aria-label="Mobile">
            {navItems.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.end} onClick={closeMobile} className={({ isActive }) => `app-mobile-link ${isActive ? "active" : ""}`}>
                <item.icon size={18} />
                <span>{item.label}</span>
              </NavLink>
            ))}
            {user?.role === "admin" && (
              <NavLink to="/admin" onClick={closeMobile} className={({ isActive }) => `app-mobile-link ${isActive ? "active" : ""}`}>
                <I.Admin size={18} />
                <span>Admin</span>
              </NavLink>
            )}
          </nav>
          <div className="app-mobile-user">
            <div className="app-mobile-user-info">
              <span className="app-avatar">{initials}</span>
              <div>
                <p className="app-profile-name">{user?.name}</p>
                <p className="app-profile-menu-email">{user?.email}</p>
              </div>
            </div>
            <button type="button" className="app-mobile-logout" onClick={handleLogout}>
              <I.Logout size={16} />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
}

export default Navbar;
