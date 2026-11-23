package com.lumiere.salon;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import org.hibernate.annotations.Nationalized;

@Entity
@Table(name = "salon_user_account", uniqueConstraints = @UniqueConstraint(columnNames = {"account_role", "person_id"}))
public class UserAccount extends BaseEntity {
    @Nationalized @Column(nullable = false, unique = true, length = 180)
    private String email;
    @JsonIgnore @Column(name = "password_hash", nullable = false, length = 100)
    private String passwordHash;
    @Column(name = "account_role", nullable = false, length = 20)
    private String role;
    @Nationalized @Column(name = "person_id", nullable = false, length = 100)
    private String personId;
    @Column(nullable = false)
    private boolean enabled = true;
    @Column(name = "security_version", nullable = false)
    private long securityVersion;
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getPasswordHash() { return passwordHash; }
    public void setPasswordHash(String passwordHash) { this.passwordHash = passwordHash; }
    public String getRole() { return role; }
    public void setRole(String role) { this.role = role; }
    public String getPersonId() { return personId; }
    public void setPersonId(String personId) { this.personId = personId; }
    public boolean isEnabled() { return enabled; }
    public void setEnabled(boolean enabled) { this.enabled = enabled; }
    public long getSecurityVersion() { return securityVersion; }
    public void setSecurityVersion(long securityVersion) { this.securityVersion = securityVersion; }
}
