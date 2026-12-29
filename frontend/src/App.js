import { Fragment, useEffect } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";

import CssBaseline from "@mui/material/CssBaseline";
import { ThemeProvider } from "@mui/material/styles";

import Configurator from "components/input/Configurator";
import Sidenav from "components/navigation/Sidenav";
import DashboardLayout from "components/layout/LayoutContainers/DashboardLayout";
import DashboardNavbar from "components/navigation/Navbars/DashboardNavbar";

import logo from "assets/images/favicon.png";
import theme from "assets/theme";
import themeDark from "assets/theme-dark";
import AuthenticationGuard from "components/authentication";
import LoginRedirect from "components/authentication/LoginRedirect";
import LogoutRedirect from "components/authentication/LogoutRedirect";

import { useMaterialUIController } from "context";
import routes from "routes.js";
import { useAuth } from "react-oidc-context";
import { isAdminUser } from "utils/auth";

export default function App() {
    const [controller] = useMaterialUIController();
    const { sidenavColor, darkMode } = controller;

    const { pathname } = useLocation();
    const { user } = useAuth();
    const isAdmin = isAdminUser(user);

    // Reset scroll on route change
    useEffect(() => {
        document.documentElement.scrollTop = 0;
        document.scrollingElement.scrollTop = 0;
    }, [pathname]);

    return (
        <ThemeProvider theme={darkMode ? themeDark : theme}>
            <CssBaseline />

            <Routes>
                <Route path="/init" element={<LoginRedirect />} />
                <Route path="/logout" element={<LogoutRedirect />} />
                <Route
                    path="/*"
                    element={
                        <AuthenticationGuard>
                            <Sidenav
                                color={sidenavColor}
                                brand={logo}
                                brandName="Risk Evaluation Assistant"
                                routes={routes}
                            />
                            <Configurator />

                            <Routes>                                
                                {routes
                                    .filter(({ route, component }) => route && component)
                                    .map(({ key, name, route, component, adminOnly, isRecordForm }) => (
                                        <Route
                                            key={key}
                                            path={route}
                                            element={
                                                <DashboardLayout>
                                                    <DashboardNavbar title={name} routes={routes} />
                                                    {adminOnly && !isAdmin ? (
                                                        <Navigate to="/datasets" replace />
                                                    ) : (
                                                        // The routes of a form use the same component. The
                                                        // address as key starts it again for another record.
                                                        <Fragment key={isRecordForm ? pathname : undefined}>
                                                            {component}
                                                        </Fragment>
                                                    )}
                                                </DashboardLayout>
                                            }
                                        />
                                    ))}

                                {/* Fallback to /datasets */}
                                <Route
                                    path="*"
                                    element={
                                        <DashboardLayout>
                                            <DashboardNavbar routes={routes} />
                                            <Navigate to="/datasets" replace />
                                        </DashboardLayout>
                                    }
                                />
                            </Routes>
                        </AuthenticationGuard>
                    }
                />
            </Routes>
        </ThemeProvider>
    );
}
