import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

/** Sends signed-out visitors to the login page (and back afterwards). */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const location = useLocation();
  if (!user) {
    // First visit to the home page shows the Welcome screen; deep links go straight to login.
    const target = location.pathname === '/' ? '/welcome' : '/login';
    return <Navigate to={target} replace state={{ from: location.pathname + location.search }} />;
  }
  return <>{children}</>;
}

/** Admin-only pages: everyone else is sent to Discover. */
export function RequireAdmin({ children }: { children: ReactNode }) {
  const { isAdmin } = useAuth();
  if (!isAdmin) return <Navigate to="/" replace />;
  return <>{children}</>;
}
