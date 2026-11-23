package com.lumiere.salon;

import jakarta.validation.constraints.*;

public record RegistrationRequest(
        @NotBlank @Size(max = 60) String firstName,
        @NotBlank @Size(max = 60) String lastName,
        @Email @NotBlank @Size(max = 180) String email,
        @NotBlank @Pattern(regexp = "\\+?[0-9\\s()\\-]{10,20}") String phone,
        @NotNull @Size(min = 8, max = 72) String password,
        @NotNull String repeatPassword,
        @AssertTrue boolean consent) {
    @AssertTrue public boolean isPasswordMatching() { return password != null && password.equals(repeatPassword); }
}
