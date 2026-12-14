package com.example.demo;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AppointmentRepository extends JpaRepository<Appointment, String> {
    List<Appointment> findByCustomerId(String customerId);

    @Query("select a from Appointment a where a.date > :date order by a.date, a.time")
    List<Appointment> findByDateAfter(@Param("date") String date);
}
