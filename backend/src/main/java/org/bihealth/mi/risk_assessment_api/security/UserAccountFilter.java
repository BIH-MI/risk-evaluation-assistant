package org.bihealth.mi.risk_assessment_api.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.bihealth.mi.risk_assessment_api.service.UserAccountService;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.filter.OncePerRequestFilter;
import org.springframework.web.servlet.HandlerExceptionResolver;

import java.io.IOException;

/**
 * Replaces the user name of the access token by the name that is linked to the account.
 *
 * <p>The access rules compare user names. This filter ensures for every request that such a
 * name stands for one Keycloak account, no matter how the account is named at the moment.</p>
 */
@RequiredArgsConstructor
public class UserAccountFilter extends OncePerRequestFilter {

    private final UserAccountService userAccountService;
    private final HandlerExceptionResolver exceptionResolver;

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {
        try {
            identifyUser();
        } catch (RuntimeException e) {
            // Exceptions of a filter do not reach the GlobalExceptionHandler by themselves.
            exceptionResolver.resolveException(request, response, null, e);
            return;
        }
        filterChain.doFilter(request, response);
    }

    private void identifyUser() {
        if (SecurityContextHolder.getContext().getAuthentication() instanceof JwtAuthenticationToken token) {
            String username = userAccountService.getUsername(token.getToken().getSubject(), token.getName());

            SecurityContext context = SecurityContextHolder.createEmptyContext();
            context.setAuthentication(new JwtAuthenticationToken(token.getToken(), token.getAuthorities(), username));
            SecurityContextHolder.setContext(context);
        }
    }
}
