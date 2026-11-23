package com.lumiere.salon;

import com.fasterxml.jackson.databind.node.ObjectNode;
import jakarta.validation.Valid;
import jakarta.validation.constraints.PositiveOrZero;
import java.io.IOException;
import org.springframework.web.bind.annotation.*;

/** JSON endpoints used by the existing calendar and modal forms. */
@RestController
@RequestMapping("/api")
public class SalonRestController {
    private final SalonService salon;
    private final SeedService seed;
    public SalonRestController(SalonService salon, SeedService seed) { this.salon = salon; this.seed = seed; }
    @GetMapping("/state")
    public ObjectNode state() { return salon.visibleState(); }
    @PostMapping("/changes")
    public ObjectNode save(@Valid @RequestBody ChangeRequest request) { return salon.save(request); }
    @GetMapping("/availability")
    public com.fasterxml.jackson.databind.node.ArrayNode availability(@RequestParam String employeeId, @RequestParam String date,
            @RequestParam String serviceId, @RequestParam(defaultValue = "") String excludeId) {
        return salon.availability(employeeId, date, serviceId, excludeId);
    }
}
