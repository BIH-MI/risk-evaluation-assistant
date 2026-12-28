import { useEffect } from "react";
import { useAuth } from "react-oidc-context";
import { useLocation } from "react-router-dom";

const LoginRedirect = () => {
  const { activeNavigator, isLoading, signinRedirect } = useAuth();
  const { state } = useLocation();
  const returnTo = state?.from;

  useEffect(() => {
    if (!isLoading && !activeNavigator) {
      signinRedirect({ state: { returnTo } });
    }
  }, [activeNavigator, isLoading, returnTo, signinRedirect]);

  // Return null to render nothing (blank screen) while redirecting
  return null;
};

export default LoginRedirect;
