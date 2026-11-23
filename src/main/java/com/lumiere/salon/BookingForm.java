package com.lumiere.salon;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

public record BookingForm(
        @NotBlank(message = "Bir hizmet seçin.") @Size(max = 100) String serviceId,
        @NotBlank(message = "Bir uzman seçin.") @Size(max = 100) String employeeId,
        @NotBlank(message = "Randevu tarihini seçin.") @Size(max = 10) String date,
        @NotBlank(message = "Randevu saatini seçin.") @Size(max = 5) String time,
        @Size(max = 1000, message = "Randevu notu en fazla 1000 karakter olabilir.") String note,
        @Pattern(regexp = "SMS|E-posta|Telefon", message = "Geçerli bir iletişim tercihi seçin.") @NotNull String contact,
        @Size(max = 30, message = "Kampanya kodu en fazla 30 karakter olabilir.") String code,
        @NotNull(message = "Randevu bilgilerini onaylayın.") @AssertTrue(message = "Randevu bilgilerini onaylayın.") Boolean consent,
        @NotNull(message = "Sayfayı yenileyip tekrar deneyin.") @PositiveOrZero Long revision) {

    public record Schedule(
            @NotBlank @Size(max = 10) String date,
            @NotBlank @Size(max = 5) String time,
            @NotNull @PositiveOrZero Long revision) {}
}
