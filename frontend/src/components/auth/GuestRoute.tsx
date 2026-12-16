import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';

interface LocationState {
  from?: {
    pathname?: string;
    search?: string;
  };
}

export const GuestRoute: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();
  const state = location.state as LocationState | null;

  if (isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-200 border-t-brand-600" />
      </div>
    );
  }

  if (isAuthenticated) {
    const target = state?.from?.pathname
      ? `${state.from.pathname}${state.from.search ?? ''}`
      : '/dashboard';
    return <Navigate to={target} replace />;
  }

  return children ? <>{children}</> : <Outlet />;
};
