import { Navigate } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { LoadingState } from './StateViews';

export function ProtectedRoute({
  children,
  requirePengurus = false,
}: {
  children: ReactNode;
  requirePengurus?: boolean;
}) {
  const { session, profile, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white">
        <LoadingState message="Memeriksa sesi masuk..." />
      </div>
    );
  }

  if (!session) {
    return <Navigate to="/login" replace />;
  }

  if (requirePengurus && profile?.role !== 'pengurus') {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}
