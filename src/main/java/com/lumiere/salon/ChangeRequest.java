package com.lumiere.salon;

import com.fasterxml.jackson.databind.JsonNode;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.List;

/** A modal may change several related records; they commit in one transaction. */
public record ChangeRequest(
        @PositiveOrZero long revision,
        @NotNull @Size(min = 1, max = 200) List<@Valid Change> changes) {
    public record Change(
            @NotBlank String collection,
            @NotBlank @Size(max = 100) String id,
            @Pattern(regexp = "upsert|delete") @NotNull String operation,
            JsonNode value) {}
}
