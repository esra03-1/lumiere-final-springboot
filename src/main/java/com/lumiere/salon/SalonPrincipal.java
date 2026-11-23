package com.lumiere.salon;

import java.util.Collection;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

public record SalonPrincipal(String id, String email, String password, String role, String personId,
        long securityVersion, boolean enabled) implements UserDetails {
    public static SalonPrincipal of(UserAccount account, boolean active) {
        return new SalonPrincipal(account.getId(), account.getEmail(), account.getPasswordHash(), account.getRole(),
                account.getPersonId(), account.getSecurityVersion(), account.isEnabled() && active);
    }
    @Override public String getUsername() { return email; }
    @Override public String getPassword() { return password; }
    @Override public String toString() { return "SalonPrincipal[" + id + ", " + role + "]"; }
    @Override public boolean isEnabled() { return enabled; }
    @Override public Collection<? extends GrantedAuthority> getAuthorities() {
        return java.util.List.of(new SimpleGrantedAuthority("ROLE_" + role.toUpperCase(java.util.Locale.ROOT)));
    }
}
