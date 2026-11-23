package com.lumiere.salon;

import org.springframework.data.jpa.repository.JpaRepository;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

public interface SalonSettingsRepository extends JpaRepository<SalonSettings, String> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select s from SalonSettings s where s.id = 'salon'")
    SalonSettings lockSettings();
}
