package com.example.demo;

import jakarta.validation.Valid;
import java.time.LocalDate;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/appointments")
public class AppointmentRestController {
    private final AppointmentService service;

    public AppointmentRestController(AppointmentService service) {
        this.service = service;
    }

    @GetMapping
    public List<Appointment> findAll() {
        return service.getAllAppointments();
    }

    @GetMapping("/{id}")
    public Appointment findById(@PathVariable String id) {
        return service.getAppointmentById(id);
    }

    @GetMapping("/find/customer/{customerId}")
    public List<Appointment> findByCustomer(@PathVariable String customerId) {
        return service.getAppointmentsByCustomer(customerId);
    }

    @GetMapping("/find/date-after/{date}")
    public List<Appointment> findByDateAfter(@PathVariable LocalDate date) {
        return service.findByDateAfter(date);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Appointment create(@Valid @RequestBody AppointmentForm form) {
        return service.saveAppointment(null, form);
    }

    @PutMapping("/{id}")
    public Appointment update(@PathVariable String id, @Valid @RequestBody AppointmentForm form) {
        return service.saveAppointment(id, form);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable String id, @RequestParam long revision) {
        service.deleteAppointment(id, revision);
    }
}
