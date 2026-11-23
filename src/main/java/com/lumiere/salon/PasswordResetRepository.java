package com.lumiere.salon;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PasswordResetRepository extends JpaRepository<PasswordReset, String> {
    List<PasswordReset> findByAccountId(String accountId);
}
