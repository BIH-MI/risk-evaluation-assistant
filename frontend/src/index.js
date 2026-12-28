import App from "App";
import "./i18n";
import SignedInUserProvider from "components/authentication/SignedInUserProvider";
import { MaterialUIControllerProvider } from "context";
import { createRoot } from "react-dom/client";
import { AuthProvider } from "react-oidc-context";
import { Provider as ReduxProvider } from "react-redux";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import { store } from "store";
import { applyPreferredLanguage } from "utils/preferredLanguage";

const container = document.getElementById("app");
const root = createRoot(container);

// Forms can ask before they are left only with this type of router (useBlocker).
const router = createBrowserRouter([
  {
    path: "*",
    element: (
      <MaterialUIControllerProvider>
        <App />
      </MaterialUIControllerProvider>
    ),
  },
]);

const oidcConfig = {
  authority: process.env.REACT_APP_OIDC_AUTHORITY,
  client_id: process.env.REACT_APP_OIDC_CLIENT_ID,
  redirect_uri: process.env.REACT_APP_OIDC_REDIRECT_URI,
  post_logout_redirect_uri: process.env.REACT_APP_OIDC_POST_LOGOUT_REDIRECT_URI,
  response_type: "code",
  scope: "openid profile email",
  automaticSilentRenew: true,
  monitorSession: true,
  onSigninCallback: (user) => {
    applyPreferredLanguage(user);
    // Returns to the page that was requested before the sign-in.
    return router.navigate(user?.state?.returnTo ?? "/", { replace: true });
  },
};

root.render(
  <ReduxProvider store={store}>
    <AuthProvider {...oidcConfig}>
      <SignedInUserProvider>
        <RouterProvider router={router} />
      </SignedInUserProvider>
    </AuthProvider>
  </ReduxProvider>
);
