import { useEffect, useState, useSyncExternalStore } from "react";
import PropTypes from "prop-types";
import { useAuth, hasAuthParams } from "react-oidc-context";
import { useLocation, Navigate } from "react-router-dom";

import { sessionState } from "api/httpClient";
import AccountRefusedDialog from "components/authentication/AccountRefusedDialog";
import SessionEndedDialog from "components/authentication/SessionEndedDialog";
import FormLoading from "components/feedback/FormLoading";
import { useSessionExpired } from "hooks/session/useSessionExpired";

/**
 * Shows the pages to signed-in users only.
 *
 * Once opened, the pages stay open when the session ends. Closing them would
 * discard the entries of a form. The user signs in again on top of the page.
 */
export default function AuthenticationGuard({ children }) {
  const {
    activeNavigator,
    events,
    isAuthenticated,
    isLoading,
    removeUser,
    user,
  } = useAuth();
  const { pathname } = useLocation();
  const sessionExpired = useSessionExpired();
  const isAccountRefused = useSyncExternalStore(
    sessionState.subscribe,
    sessionState.isAccountRefused
  );

  const token = isAuthenticated ? user.access_token : null;
  const userId = isAuthenticated ? user.profile.sub : null;

  // The user for whom the pages were opened.
  const [pageUserId, setPageUserId] = useState(null);
  const isOpen = pageUserId !== null;
  const hasSessionEnded = isOpen && (!isAuthenticated || sessionExpired);
  const isOtherUser = isOpen && isAuthenticated && userId !== pageUserId;

  // Scroll to top on route change
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  useEffect(() => {
    if (userId) setPageUserId((current) => current ?? userId);
  }, [userId]);

  useEffect(() => events.addAccessTokenExpired(sessionState.expire), [events]);

  useEffect(() => {
    if (token) sessionState.reset();
  }, [token]);

  // Otherwise, reloading the page would continue with the stored token.
  useEffect(() => {
    if (hasSessionEnded) removeUser();
  }, [hasSessionEnded, removeUser]);

  // The open pages contain data and entries of the previous user.
  useEffect(() => {
    if (isOtherUser) window.location.assign("/");
  }, [isOtherUser]);

  // Protect the OIDC callback from being interrupted by React Router.
  const isSigningIn = isLoading || Boolean(activeNavigator) || hasAuthParams();

  if (!isOpen && !isAuthenticated && !isSigningIn) {
    return <Navigate to="/init" replace state={{ from: pathname }} />;
  }

  if (!isOpen || isOtherUser) return <FormLoading minHeight="100vh" />;

  if (isAccountRefused) return <AccountRefusedDialog />;

  return (
    <>
      {children}
      {hasSessionEnded && <SessionEndedDialog />}
    </>
  );
}

AuthenticationGuard.propTypes = {
  children: PropTypes.node.isRequired,
};
