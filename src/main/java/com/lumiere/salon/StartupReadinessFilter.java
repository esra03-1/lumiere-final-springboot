package com.lumiere.salon;

import jakarta.servlet.*;
import jakarta.servlet.http.*;
import java.io.IOException;
import org.springframework.boot.availability.*;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/** Do not serve domain pages while initial seed/account transactions are running. */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 20)
public class StartupReadinessFilter extends OncePerRequestFilter {
    private final ApplicationAvailability availability;
    public StartupReadinessFilter(ApplicationAvailability availability) { this.availability = availability; }
    @Override protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain) throws ServletException, IOException {
        if (availability.getReadinessState() == ReadinessState.ACCEPTING_TRAFFIC) { chain.doFilter(request, response); return; }
        response.setStatus(503); response.setHeader("Retry-After", "2"); response.setHeader("Cache-Control", "no-store");
        response.setCharacterEncoding("UTF-8");
        if (request.getRequestURI().startsWith(request.getContextPath() + "/api/")) {
            response.setContentType("application/json");
            response.getWriter().write("{\"message\":\"Salon hazırlanıyor. Birkaç saniye sonra yeniden deneyin.\"}");
        } else {
            response.setContentType("text/html");
            response.getWriter().write("<!doctype html><html lang=\"tr\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">"
                    + (request.getMethod().equals("GET") ? "<meta http-equiv=\"refresh\" content=\"2\">" : "")
                    + "<title>Lumière hazırlanıyor</title></head><body style=\"font-family:system-ui;max-width:600px;margin:15vh auto;padding:24px;color:#294d41;background:#f7f9f6\">"
                    + "<h1>Salon hazırlanıyor.</h1><p>Birkaç saniye içinde yeniden deneyebilirsiniz.</p></body></html>");
        }
    }
}
