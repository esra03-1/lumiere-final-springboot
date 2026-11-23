package com.lumiere.salon;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "salon_password_reset")
public class PasswordReset extends BaseEntity {
    @Column(name = "account_id", nullable = false, length = 100)
    private String accountId;
    @Column(name = "expires_at", nullable = false)
    private Instant expiresAt;
    @Column(nullable = false)
    private boolean used;
    public String getAccountId() { return accountId; }
    public void setAccountId(String accountId) { this.accountId = accountId; }
    public Instant getExpiresAt() { return expiresAt; }
    public void setExpiresAt(Instant expiresAt) { this.expiresAt = expiresAt; }
    public boolean isUsed() { return used; }
    public void setUsed(boolean used) { this.used = used; }
}
