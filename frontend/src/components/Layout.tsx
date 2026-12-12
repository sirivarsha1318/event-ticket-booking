import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { Logo } from './Logo';
import { cx } from './ui';

const navClass = ({ isActive }: { isActive: boolean }) =>
  cx('rounded-full px-5 py-2.5 text-[15px] font-medium transition', isActive ? 'bg-[#ffffff1a] text-text' : 'text-muted hover:text-text');

/** App shell: glowing background, rounded frame and the Queue header. */
export function Layout() {
  const { user, isAdmin, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-black p-2 sm:p-6 lg:px-[89px] lg:py-[82px]">
      <div className="relative mx-auto max-w-[1550px] overflow-hidden rounded-[40px] border border-[#ffffff38] bg-panel px-4 pb-14 pt-6 sm:px-8 lg:rounded-[90px] lg:px-[55px] lg:pt-[39px]">
        <Glow />
        <header className="relative mb-[18px] flex min-h-14 flex-wrap items-center justify-between gap-4">
          <Link to="/" aria-label="Featured events">
            <Logo />
          </Link>
          <nav className="order-3 flex w-full justify-center gap-1 sm:order-none sm:w-auto">
            <NavLink to="/discover" className={navClass}>
              Discover
            </NavLink>
            <NavLink to="/my-tickets" className={navClass}>
              My tickets
            </NavLink>
            <NavLink to="/account/help" className={navClass}>
              Help
            </NavLink>
            {isAdmin && (
              <NavLink to="/admin/events" className={(s) => cx(navClass(s), 'flex items-center gap-2', !s.isActive && 'text-peach')}>
                <span className="h-1.5 w-1.5 rounded-full bg-peach" />
                Admin
              </NavLink>
            )}
          </nav>
          <div className="relative">
            <button
              aria-label="Account menu"
              onClick={() => setMenuOpen((o) => !o)}
              className="h-11 w-11 rounded-full bg-gradient-to-br from-[#e8642f] to-[#5f9e8f]"
            />
            {menuOpen && (
              <div className="absolute right-0 z-40 mt-2 w-56 rounded-2xl border border-white/10 bg-[#12151c] p-3 text-sm shadow-xl">
                <p className="font-medium">{user?.name}</p>
                <p className="mb-3 truncate text-xs text-dim">{user?.email}</p>
                {[
                  ['/account/profile', 'Profile'],
                  ['/account/payment-methods', 'Payment methods'],
                  ['/account/notifications', 'Notifications'],
                ].map(([to, label]) => (
                  <Link key={to} to={to} onClick={() => setMenuOpen(false)} className="block rounded-xl px-3 py-2 text-muted hover:bg-white/5 hover:text-text">
                    {label}
                  </Link>
                ))}
                <button
                  className="w-full rounded-xl px-3 py-2 text-left text-muted hover:bg-white/5 hover:text-text"
                  onClick={() => {
                    logout();
                    navigate('/welcome');
                  }}
                >
                  Log out
                </button>
              </div>
            )}
          </div>
        </header>
        <main className="relative">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

/** The teal (top-right) and orange (bottom-left) glows from the Figma panel. */
export function Glow({ fixed = false }: { fixed?: boolean }) {
  return (
    <div aria-hidden="true" className={cx('pointer-events-none inset-0', fixed ? 'fixed' : 'absolute')}>
      <div className="absolute -top-[100px] right-[-30px] h-[420px] w-[760px] max-w-full rounded-full bg-[#2b6b67]/55 blur-[110px]" />
      <div className="absolute bottom-[-60px] left-[-120px] h-[440px] w-[760px] max-w-full rounded-full bg-[#b5502c]/45 blur-[110px]" />
    </div>
  );
}
