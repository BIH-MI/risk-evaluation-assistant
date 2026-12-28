import { useEffect, useMemo, useState } from "react";
import PropTypes from "prop-types";
import { AuthContext, useAuth } from "react-oidc-context";

/**
 * Keeps the signed-in user available after the session has ended.
 *
 * The pages stay open until the user signs in again. Without the user, they would
 * no longer know the user's role and close the forms that need admin rights.
 */
export default function SignedInUserProvider({ children }) {
  const auth = useAuth();
  const [lastUser, setLastUser] = useState(null);

  useEffect(() => {
    if (auth.user) setLastUser(auth.user);
  }, [auth.user]);

  const value = useMemo(
    () => ({ ...auth, user: auth.user ?? lastUser }),
    [auth, lastUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

SignedInUserProvider.propTypes = {
  children: PropTypes.node.isRequired,
};
