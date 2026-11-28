/**
 * src/components/auth/AuthGuard.tsx
 * ─────────────────────────────────
 * Route wrapper component that checks authentication state.
 * If the user is not authenticated, redirects to /login.
 * Renders children (protected page content) only when authenticated.
 */

import { Navigate } from 'react-router-dom';
import { useAuthStore } from '../../stores/authStore';

interface AuthGuardProps {
  children: React.ReactNode;
  /** Optional: require a specific role (e.g., 'admin') */
  requiredRole?: 'admin' | 'faculty' | 'student';
}

export default function AuthGuard({ children, requiredRole }: AuthGuardProps) {
  const { user, isAuthenticated } = useAuthStore();

  if (!isAuthenticated()) {
    return <Navigate to="/login" replace />;
  }

  if (requiredRole && user?.role !== requiredRole) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}
