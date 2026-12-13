import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-full px-4 py-2 text-sm font-semibold transition ${isActive ? 'bg-ink text-paper' : 'hover:bg-ink/5'}`;

export function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const [open, setOpen] = useState(false);

  const links = user && (
    <>
      <NavLink to="/" end className={linkClass} onClick={() => setOpen(false)}>
        Events
      </NavLink>
      <NavLink to="/bookings" className={linkClass} onClick={() => setOpen(false)}>
        My Bookings
      </NavLink>
      {isAdmin && (
        <NavLink to="/admin" className={linkClass} onClick={() => setOpen(false)}>
          Manage
        </NavLink>
      )}
    </>
  );

  return (
    <header className="sticky top-0 z-40 border-b border-ink/10 bg-paper/85 backdrop-blur">
      <nav className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link to="/" className="flex items-center gap-2">
          <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden>
            <path d="M4 8h24v5a3 3 0 0 0 0 6v5H4v-5a3 3 0 0 0 0-6z" fill="#e4572e" />
            <path d="M12 9v14" stroke="#f6f1e7" strokeWidth="1.5" strokeDasharray="2 2" />
          </svg>
          <span className="font-display text-xl font-extrabold tracking-tight">Stubs</span>
        </Link>

        {user && (
          <>
            <div className="hidden items-center gap-1 md:flex">{links}</div>
            <div className="hidden items-center gap-3 md:flex">
              <span className="text-sm text-ink-soft">
                {user.name}
                {isAdmin && <span className="ml-2 rounded-full bg-accent/15 px-2 py-0.5 text-xs font-semibold text-accent-dark">Admin</span>}
              </span>
              <button onClick={logout} className="btn-ghost !py-2">
                Log out
              </button>
            </div>
            <button
              className="rounded-full p-2 hover:bg-ink/5 md:hidden"
              aria-label="Menu"
              aria-expanded={open}
              onClick={() => setOpen((o) => !o)}
            >
              <svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="2">
                {open ? <path d="M5 5l12 12M17 5L5 17" /> : <path d="M3 6h16M3 11h16M3 16h16" />}
              </svg>
            </button>
          </>
        )}
      </nav>

      {user && open && (
        <div className="flex flex-col gap-1 border-t border-ink/10 px-4 py-3 md:hidden">
          {links}
          <button onClick={logout} className="btn-ghost mt-2">
            Log out ({user.name})
          </button>
        </div>
      )}
    </header>
  );
}
