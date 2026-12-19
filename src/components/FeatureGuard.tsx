import { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useBranding } from '@/contexts/BrandingContext';
import { useAuth } from '@/contexts/AuthContext';
import { Loader2 } from 'lucide-react';

interface FeatureGuardProps {
  feature: 'microcourses' | 'career_guide' | 'achievements' | 'progress' | 'curriculum';
  // Quando true, exige sessão válida: deslogado vai para /auth com
  // redirect de volta para a rota original (padrão do AuthPage).
  requireAuth?: boolean;
  children: ReactNode;
}

export function FeatureGuard({ feature, requireAuth = false, children }: FeatureGuardProps) {
  const { settings, isLoading } = useBranding();
  const { user, isLoading: authLoading } = useAuth();
  const location = useLocation();

  if (isLoading || (requireAuth && authLoading)) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  const isEnabled = settings.features[feature];

  if (!isEnabled) {
    return <Navigate to="/" replace />;
  }

  if (requireAuth && !user) {
    const redirect = encodeURIComponent(`${location.pathname}${location.search}`);
    return <Navigate to={`/auth?redirect=${redirect}`} replace />;
  }

  return <>{children}</>;
}
