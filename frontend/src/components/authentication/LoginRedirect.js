import { useEffect } from "react";
import { useAuth } from "react-oidc-context";
import { useLocation } from "react-router-dom";

import FormLoading from "components/feedback/FormLoading";

const LoginRedirect = () => {
  const { activeNavigator, isLoading, signinRedirect } = useAuth();
  const { state } = useLocation();
  const returnTo = state?.from;

  useEffect(() => {
    if (!isLoading && !activeNavigator) {
      signinRedirect({ state: { returnTo } });
    }
  }, [activeNavigator, isLoading, returnTo, signinRedirect]);

  // Shown until the browser has opened the sign-in page.
  return <FormLoading minHeight="100vh" />;
};

export default LoginRedirect;
