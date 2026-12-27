import { useState, useRef, useEffect } from 'react';

function initials(name = '') {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase() || 'KB';
}

const NAV_ITEMS = [
  { href: '#scoreboard', label: 'Scoreboard' },
  { href: '#commentary', label: 'Commentary' },
  { href: '#companion', label: 'AI Companion' },
  { href: '#predict', label: 'Predictions' },
  { href: '#chat', label: 'Fan Stand' },
];

export default function Navbar({ status, user, onLogout }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [activeHref, setActiveHref] = useState('#scoreboard');
  const menuRef = useRef(null);

  useEffect(() => {
    function handleOutside(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    const sections = NAV_ITEMS.map((item) => document.querySelector(item.href)).filter(Boolean);
    if (!sections.length || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target?.id) {
          setActiveHref(`#${visible[0].target.id}`);
        }
      },
      { rootMargin: '-25% 0px -60% 0px', threshold: 0 }
    );

    sections.forEach((sec) => observer.observe(sec));
    return () => observer.disconnect();
  }, []);

  const isLive = status === 'Live';
  const isOffline = status === 'API offline';

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <a
          className="brand"
          href="#top"
          aria-label="Krikbuzz Live home"
          onClick={() => setActiveHref('#scoreboard')}
        >
          <span className="brand-mark" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
              <rect x="6" y="6" width="2" height="13" rx="0.5" fill="currentColor" />
              <rect x="11" y="6" width="2" height="13" rx="0.5" fill="currentColor" />
              <rect x="16" y="6" width="2" height="13" rx="0.5" fill="currentColor" />
              <rect x="5" y="4" width="6.5" height="1.6" rx="0.5" fill="#B7F56A" />
              <rect x="12.5" y="4" width="6.5" height="1.6" rx="0.5" fill="#B7F56A" />
            </svg>
          </span>
          <span className="brand-wordmark">
            KRIK<span className="brand-accent">BUZZ</span>
          </span>
        </a>

        <nav className="nav-links" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const active = activeHref === item.href;
            return (
              <a
                key={item.href}
                className={`nav-link ${active ? 'is-active' : ''}`}
                href={item.href}
                aria-current={active ? 'location' : undefined}
                onClick={() => setActiveHref(item.href)}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        <div className="nav-right">
          <div
            className={`live-indicator ${isLive ? 'is-live' : ''} ${isOffline ? 'is-offline' : ''}`}
            role="status"
            aria-live="polite"
          >
            <span className="live-indicator-dot" aria-hidden="true" />
            <span className="live-indicator-label">{status}</span>
          </div>

          <span className="nav-divider" aria-hidden="true" />

          {user ? (
            <div className="profile-wrap" ref={menuRef}>
              <button
                type="button"
                className="profile-trigger"
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                onClick={() => setMenuOpen((o) => !o)}
              >
                <span className="profile-avatar">{initials(user.name)}</span>
                <span className="profile-name">{user.name}</span>
                <svg
                  className={`profile-chevron ${menuOpen ? 'is-open' : ''}`}
                  width="12"
                  height="12"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M6 9l6 6 6-6"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>

              {menuOpen && (
                <div className="profile-dropdown" role="menu">
                  <div className="profile-dropdown-head">
                    <strong>{user.name}</strong>
                    <span>{user.email}</span>
                    <span className="profile-role">{user.role}</span>
                  </div>
                  <button
                    type="button"
                    className="profile-signout"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onLogout();
                    }}
                  >
                    Sign out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <a className="nav-signin-btn" href="#account">
              Sign in
            </a>
          )}

          <button
            type="button"
            className="mobile-menu-btn"
            aria-expanded={mobileNavOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={mobileNavOpen ? 'Close navigation menu' : 'Open navigation menu'}
            onClick={() => setMobileNavOpen((v) => !v)}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              {mobileNavOpen ? (
                <path
                  d="M6 6l12 12M18 6L6 18"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              ) : (
                <path
                  d="M4 7h16M4 12h16M4 17h16"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              )}
            </svg>
          </button>
        </div>
      </div>

      {mobileNavOpen && (
        <nav
          id="mobile-nav-drawer"
          className="mobile-nav-drawer"
          aria-label="Mobile navigation"
        >
          {NAV_ITEMS.map((item) => {
            const active = activeHref === item.href;
            return (
              <a
                key={item.href}
                className={`mobile-nav-link ${active ? 'is-active' : ''}`}
                href={item.href}
                onClick={() => {
                  setActiveHref(item.href);
                  setMobileNavOpen(false);
                }}
              >
                {item.label}
              </a>
            );
          })}
          <a
            className="mobile-nav-link"
            href="#account"
            onClick={() => setMobileNavOpen(false)}
          >
            {user ? 'Account' : 'Sign in'}
          </a>
        </nav>
      )}
    </header>
  );
}
