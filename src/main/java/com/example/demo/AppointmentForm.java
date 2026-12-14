package com.example.demo;

import jakarta.validation.constraints.*;

public record AppointmentForm(
        @NotNull @PositiveOrZero Long revision,
        @NotBlank String customerId, @NotBlank String employeeId, @NotBlank String serviceId,
        @NotBlank String date, @NotBlank String time, @NotBlank String status,
        @Size(max = 2000) String note) {
    static AppointmentForm from(Appointment item, long revision) {
        return new AppointmentForm(revision, item.getCustomerId(), item.getEmployeeId(),
                item.getServiceId(), item.getDate(), item.getTime(), item.getStatus(), item.getNote());
    }
}
