import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from './AuthProvider';
import FullPageLoader from '../components/common/FullPageLoader';

interface LocationState {
  from?: { pathname?: string };
}

export default function PublicOnly() {
  const { status } = useAuth();
  const location = useLocation();
  const dest = (location.state as LocationState | null)?.from?.pathname || '/feed';

  if (status === 'loading') return <FullPageLoader />;
  if (status === 'authed') return <Navigate to={dest} replace />;
  return <Outlet />;
}
