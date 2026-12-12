import type { ReactNode } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext';
import { cx } from '../../components/ui';

const items = [
  { to: '/account/profile', label: 'Profile' },
  { to: '/my-tickets', label: 'My tickets' },
  { to: '/account/payment-methods', label: 'Payment methods' },
  { to: '/account/notifications', label: 'Notifications' },
  { to: '/account/security', label: 'Security' },
  { to: '/account/help', label: 'Help center' },
];

/** Account pages: the left sidebar from the Figma Profile screens + page content. */
export function AccountLayout({ children }: { children: ReactNode }) {
  const { logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="grid gap-5 lg:grid-cols-[290px_1fr]">
      <aside className="flex flex-col rounded-[32px] border border-[#ffffff24] bg-[#0c0e149e] p-5 backdrop-blur-[24px] lg:min-h-[794px]">
        <p className="mb-2 px-1 text-[11px] font-semibold tracking-[1.2px] text-dim">ACCOUNT</p>
        <nav className="flex gap-1 overflow-x-auto lg:flex-col">
          {items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cx(
                  'flex shrink-0 items-center gap-3 rounded-2xl px-4 py-3 text-[15px] transition',
                  isActive ? 'bg-[#ffffff1a] text-text' : 'text-muted hover:bg-white/5 hover:text-text',
                )
              }
            >
              <span className="h-2 w-2 rounded-full bg-current opacity-70" />
              {item.label}
            </NavLink>
          ))}
        </nav>
        <button
          onClick={() => {
            logout();
            navigate('/welcome');
          }}
          className="mt-4 flex items-center gap-3 rounded-2xl px-4 py-3 text-left text-[15px] text-peach hover:bg-white/5 lg:mt-auto"
        >
          <span className="h-2 w-2 rounded-full bg-peach" />
          Log out
        </button>
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

/** Small "Saved" confirmation shown after saving settings. */
export function SavedNote({ show }: { show: boolean }) {
  return (
    <span role="status" className={cx('text-sm text-mint transition-opacity', show ? 'opacity-100' : 'opacity-0')}>
      Saved
    </span>
  );
}
