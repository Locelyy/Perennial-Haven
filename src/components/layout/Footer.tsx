import { Link } from 'react-router-dom';
import { container } from '../../styles/ui';

export function Footer() {
  return (
    <footer className="mt-auto border-t border-rule bg-ivory py-[clamp(2.5rem,5vw,3.75rem)]">
      <div className={`${container} flex flex-col gap-7 md:flex-row md:items-end md:justify-between`}>
        <div className="flex flex-col gap-[0.45rem]">
          <p className="font-display text-[1.5rem] leading-[1.1] font-medium text-forest">PerennialHaven</p>
          <p className="max-w-[42ch] text-sm text-brown">Digital flower catalogue for browsing collections and 3D bouquet views.</p>
        </div>

        <nav aria-label="Footer navigation">
          <ul className="flex flex-wrap gap-x-6 gap-y-2">
            <li>
              <Link to="/" className="inline-flex min-h-11 items-center text-sm text-ink no-underline decoration-auto transition-[color] hover:text-forest hover:underline">
                Home
              </Link>
            </li>
            <li>
              <Link to="/collections" className="inline-flex min-h-11 items-center text-sm text-ink no-underline decoration-auto transition-[color] hover:text-forest hover:underline">
                Collections
              </Link>
            </li>
            <li>
              <Link to="/3d" className="inline-flex min-h-11 items-center text-sm text-ink no-underline decoration-auto transition-[color] hover:text-forest hover:underline">
                3D Experience
              </Link>
            </li>
            <li>
              <Link to="/gallery" className="inline-flex min-h-11 items-center text-sm text-ink no-underline decoration-auto transition-[color] hover:text-forest hover:underline">
                Gallery
              </Link>
            </li>
            <li>
              <Link to="/reviews" className="inline-flex min-h-11 items-center text-sm text-ink no-underline decoration-auto transition-[color] hover:text-forest hover:underline">
                Reviews
              </Link>
            </li>
            <li>
              <Link to="/about" className="inline-flex min-h-11 items-center text-sm text-ink no-underline decoration-auto transition-[color] hover:text-forest hover:underline">
                About
              </Link>
            </li>
            <li>
              <Link to="/contact" className="inline-flex min-h-11 items-center text-sm text-ink no-underline decoration-auto transition-[color] hover:text-forest hover:underline">
                Contact
              </Link>
            </li>
          </ul>
        </nav>
      </div>
    </footer>
  );
}
