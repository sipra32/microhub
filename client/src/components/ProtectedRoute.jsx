import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function ProtectedRoute({ roles, children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="container page-shell">
        <div className="card card-pad">Loading session...</div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  if (roles && !roles.includes(user.role)) {
    return (
      <div className="container page-shell">
        <div className="alert alert-error">
          Access restricted. Your account role ({user.role}) does not have permission to view this page.
        </div>
      </div>
    );
  }

  return children;
}
