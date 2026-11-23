package com.lumiere.salon;

import org.springframework.security.authentication.InsufficientAuthenticationException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

@Component
public class CurrentActor {
    private final UserAccountRepository accounts;
    private final CustomerRepository customers;
    private final EmployeeRepository employees;
    public CurrentActor(UserAccountRepository accounts, CustomerRepository customers, EmployeeRepository employees) {
        this.accounts = accounts; this.customers = customers; this.employees = employees;
    }
    public UserAccount optional() {
        var authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !(authentication.getPrincipal() instanceof SalonPrincipal principal)) return null;
        UserAccount account = accounts.findById(principal.id()).orElse(null);
        if (account == null || !account.isEnabled() || account.getSecurityVersion() != principal.securityVersion() || !active(account)) {
            var attributes = org.springframework.web.context.request.RequestContextHolder.getRequestAttributes();
            if (attributes instanceof org.springframework.web.context.request.ServletRequestAttributes servlet) {
                var session = servlet.getRequest().getSession(false); if (session != null) session.invalidate();
            }
            SecurityContextHolder.clearContext();
            throw new InsufficientAuthenticationException("Oturum sona erdi. Yeniden giriş yapın.");
        }
        return account;
    }
    public UserAccount require() {
        UserAccount account = optional();
        if (account == null) throw new InsufficientAuthenticationException("Giriş yapın.");
        return account;
    }
    public boolean active(UserAccount account) {
        return switch (account.getRole()) {
            case "customer" -> customers.findById(account.getPersonId()).map(c -> c.getStatus().equals("Aktif")).orElse(false);
            case "employee" -> employees.findById(account.getPersonId()).map(e -> e.getStatus().equals("Aktif")).orElse(false);
            case "admin" -> true;
            default -> false;
        };
    }
}
