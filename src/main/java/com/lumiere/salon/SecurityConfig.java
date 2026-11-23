package com.lumiere.salon;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.*;
import java.io.IOException;
import java.nio.file.*;
import java.security.SecureRandom;
import java.util.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.*;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.savedrequest.HttpSessionRequestCache;

@Configuration
public class SecurityConfig {
    @Bean public PasswordEncoder passwordEncoder(@Value("${salon.password-strength:12}") int strength) { return new BCryptPasswordEncoder(strength); }

    @Bean
    public SecurityFilterChain security(HttpSecurity http, AccountDetailsService users, ObjectMapper mapper,
            @Value("${salon.security.key-file:./data/security/remember-me.key}") String keyFile) throws Exception {
        HttpSessionRequestCache cache = new HttpSessionRequestCache();
        cache.setRequestMatcher(request -> request.getMethod().equals("GET") && !request.getRequestURI().startsWith(request.getContextPath() + "/api/"));
        http.authorizeHttpRequests(auth -> auth
                .requestMatchers("/", "/index.html", "/login", "/login.html", "/register", "/register.html", "/reset-password", "/error", "/error/**",
                        "/api/auth/register", "/api/auth/recovery", "/api/auth/reset-password", "/css/**", "/js/**", "/images/**", "/vendor/**", "/media/profile/**").permitAll()
                .requestMatchers("/customer/**", "/pages/customer/**").hasRole("CUSTOMER")
                .requestMatchers("/employee/**", "/pages/employee/**").hasRole("EMPLOYEE")
                .requestMatchers("/admin/**", "/pages/admin/**", "/api/admin/**").hasRole("ADMIN")
                .requestMatchers("/api/demo/**").denyAll()
                .anyRequest().authenticated());
        http.requestCache(config -> config.requestCache(cache));
        http.formLogin(login -> login.loginPage("/login").loginProcessingUrl("/login").usernameParameter("email")
                .failureUrl("/login?error")
                .successHandler((request, response, authentication) -> {
                    SalonPrincipal principal = (SalonPrincipal) authentication.getPrincipal();
                    var saved = cache.getRequest(request, response);
                    String target = request.getContextPath() + "/" + principal.role() + "/dashboard";
                    if (saved != null) {
                        var uri = java.net.URI.create(saved.getRedirectUrl());
                        String expected = request.getContextPath() + "/" + principal.role() + "/";
                        String legacy = request.getContextPath() + "/pages/" + principal.role() + "/";
                        if (uri.getPath().startsWith(expected) || uri.getPath().startsWith(legacy))
                            target = uri.getRawPath() + (uri.getRawQuery() == null ? "" : "?" + uri.getRawQuery());
                        cache.removeRequest(request, response);
                    }
                    response.sendRedirect(target);
                }).permitAll());
        http.logout(logout -> logout.logoutUrl("/logout").logoutSuccessUrl("/login?logout")
                .invalidateHttpSession(true).clearAuthentication(true).deleteCookies("JSESSIONID", "remember-me"));
        String key = rememberKey(keyFile);
        http.rememberMe(remember -> remember.key(key).userDetailsService(users)
                .rememberMeParameter("remember").tokenValiditySeconds(14 * 24 * 60 * 60));
        http.exceptionHandling(errors -> errors
                .authenticationEntryPoint((request, response, exception) -> {
                    if (api(request)) json(mapper, response, 401, "Oturumunuz sona erdi. Yeniden giriş yapın.");
                    else response.sendRedirect(request.getContextPath() + "/login");
                })
                .accessDeniedHandler((request, response, exception) -> {
                    if (api(request)) json(mapper, response, 403, "Bu işlem için yetkiniz yok veya sayfanın oturumu güncel değil.");
                    else response.sendError(403);
                }));
        return http.build();
    }

    private boolean api(HttpServletRequest request) { return request.getRequestURI().startsWith(request.getContextPath() + "/api/"); }
    private void json(ObjectMapper mapper, HttpServletResponse response, int status, String message) throws IOException {
        response.setStatus(status); response.setCharacterEncoding("UTF-8"); response.setContentType("application/json");
        mapper.writeValue(response.getWriter(), Map.of("message", message));
    }
    private String rememberKey(String name) throws IOException {
        String configured = System.getenv("SALON_SECURITY_KEY");
        if (configured != null && configured.length() >= 32) return configured;
        Path file = Path.of(name).toAbsolutePath(); Files.createDirectories(file.getParent());
        if (!Files.exists(file)) {
            byte[] bytes = new byte[48]; new SecureRandom().nextBytes(bytes);
            try { Files.writeString(file, Base64.getEncoder().encodeToString(bytes), StandardOpenOption.CREATE_NEW); }
            catch (FileAlreadyExistsException ignored) { }
        }
        return Files.readString(file).trim();
    }
}
