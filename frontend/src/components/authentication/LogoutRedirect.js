import { useEffect } from "react";
import { useAuth } from "react-oidc-context";
import { Navigate } from "react-router-dom";

import FormLoading from "components/feedback/FormLoading";

/**
 * Signs the user out. Since this is a page of its own, a form with unsaved changes
 * asks before it is left.
 */
const LogoutRedirect = () => {
  const {
    activeNavigator,
    clearStaleState,
    isAuthenticated,
    isLoading,
    signoutRedirect,
  } = useAuth();

  const isReady = !isLoading && !activeNavigator;

  useEffect(() => {
    if (isReady && isAuthenticated) {
      clearStaleState();
      // Without this page in the browser history, going back does not sign out again.
      signoutRedirect({ redirectMethod: "replace" });
    }
  }, [clearStaleState, isAuthenticated, isReady, signoutRedirect]);

  if (isReady && !isAuthenticated) return <Navigate to="/" replace />;

  return <FormLoading minHeight="100vh" />;
};

export default LogoutRedirect;
