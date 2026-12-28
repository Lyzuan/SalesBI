import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useData } from '../contexts/DataContext';
import { UnauthorizedPage } from '../pages/UnauthorizedPage';
import { UserRole } from '../types/sales';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: UserRole[];
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, allowedRoles }) => {
  const { user, authReady } = useAuth();
  const { accessChecked, isAuthorized, userRole } = useData();

  if (!authReady || (user && !accessChecked)) {
    return (
      <div className="min-h-screen bg-[var(--color-canvas)] flex items-center justify-center p-6">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-[var(--color-petrol-200)] border-t-[var(--color-petrol-700)] rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs font-medium text-[var(--color-ink-muted)]">Verificando permissões...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!isAuthorized || !userRole) {
    return <UnauthorizedPage />;
  }

  if (allowedRoles && !allowedRoles.includes(userRole)) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
};
