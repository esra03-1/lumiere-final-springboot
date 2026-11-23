package com.lumiere.salon;

import org.springframework.security.core.userdetails.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AccountDetailsService implements UserDetailsService {
    private final UserAccountRepository accounts;
    private final CurrentActor actor;
    public AccountDetailsService(UserAccountRepository accounts, CurrentActor actor) { this.accounts = accounts; this.actor = actor; }
    @Override @Transactional(readOnly = true)
    public UserDetails loadUserByUsername(String email) {
        var account = accounts.findByEmailIgnoreCase(email.trim()).orElseThrow(() -> new UsernameNotFoundException("E-posta veya şifre hatalı."));
        return SalonPrincipal.of(account, actor.active(account));
    }
}
