import { useEffect } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuthStore } from "@/stores/authStore";

/**
 * ProtectedRoute - Wraps routes that require authentication.
 * Redirects to redirectPath (default /) when not authenticated.
 */
export function ProtectedRoute({ children, redirectPath = "/" }) {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const location = useLocation();
  const refreshProfile = useAuthStore((state) => state.refreshProfile);

  // Make sure that the stored session is still valid. The auth store signs the user out if it is not.
  useEffect(() => {
    if (isAuthenticated) refreshProfile();
  }, [isAuthenticated, refreshProfile]);

  if (!isAuthenticated) {
    return <Navigate to={redirectPath} state={{ from: location }} replace />;
  }

  return children;
}
