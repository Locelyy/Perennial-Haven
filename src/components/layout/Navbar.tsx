import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { container } from '../../styles/ui';

interface NavItem {
  to: string;
  label: string;
  end?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Home', end: true },
  { to: '/collections', label: 'Collections' },
  { to: '/3d', label: '3D Experience' },
  { to: '/gallery', label: 'Gallery' },
  { to: '/reviews', label: 'Reviews' },
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' },
];

export function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();
  const toggleBtnRef = useRef<HTMLButtonElement | null>(null);
  const isHome = location.pathname === '/';

  // Close on every navigation, including a tap on the page you're already on
  // (same address, but React Router still gives the navigation a new key).
  useEffect(() => {
    setMenuOpen(false);
  }, [location.key]);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) {
      return;
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        toggleBtnRef.current?.focus();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  const isOverlay = isHome && !scrolled && !menuOpen;

  return (
    <header
      className={`fixed top-0 right-0 left-0 z-100 border-b transition-[background-color,border-color] ${
        isOverlay ? 'border-[rgba(41,79,63,0.14)] bg-transparent' : 'border-rule bg-ivory'
      }`}
      data-nav-mode={isOverlay ? 'overlay' : 'solid'}
    >
      <div className={`${container} flex min-h-nav items-center justify-between gap-6`}>
        <Link to="/" className="inline-flex size-14 shrink-0 items-center justify-center" aria-label="PerennialHaven home">
          <img src="/logo.png" alt="" className="size-14" width={56} height={56} />
        </Link>

        <nav className="hidden md:block" aria-label="Primary navigation">
          <ul className="flex items-center gap-[clamp(1.25rem,2.5vw,2.25rem)]">
            {NAV_ITEMS.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `relative inline-flex min-h-11 items-center py-1 text-sm no-underline transition-[color] ${
                      isActive
                        ? "font-medium text-forest after:absolute after:right-0 after:bottom-[0.55rem] after:left-0 after:h-[1.5px] after:bg-forest after:content-['']"
                        : 'font-normal text-ink hover:text-forest'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <button
          ref={toggleBtnRef}
          type="button"
          className="-mr-2 inline-flex size-11 items-center justify-center rounded-sm text-forest transition-[background-color] hover:bg-sage active:bg-sage md:hidden"
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
            {menuOpen ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
          </svg>
        </button>
      </div>

      <nav
        id="mobile-navigation"
        className="border-b border-rule bg-ivory shadow-subtle md:hidden"
        aria-label="Mobile navigation"
        hidden={!menuOpen}
      >
        <div className={container}>
          <ul className="flex flex-col gap-1 pt-3 pb-5">
            {NAV_ITEMS.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `flex min-h-12 items-center border-b px-1 py-2 font-display text-[1.5rem] no-underline ${
                      isActive
                        ? 'border-forest font-semibold text-forest'
                        : 'border-[rgba(41,79,63,0.12)] text-ink hover:text-forest active:text-forest'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      </nav>
    </header>
  );
}
