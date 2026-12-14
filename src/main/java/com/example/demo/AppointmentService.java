package com.example.demo;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

@Service
public class AppointmentService {
    private final AppointmentRepository repository;
    private final SalonService salon;
    private final ObjectMapper mapper;

    public AppointmentService(AppointmentRepository repository, SalonService salon, ObjectMapper mapper) {
        this.repository = repository;
        this.salon = salon;
        this.mapper = mapper;
    }

    public List<Appointment> getAllAppointments() {
        return repository.findAll(Sort.by("date", "time", "id"));
    }

    public Appointment getAppointmentById(String id) {
        return repository.findById(id).orElseThrow(() ->
                new DomainException("Randevu bulunamadı.", HttpStatus.NOT_FOUND));
    }

    public List<Appointment> getAppointmentsByCustomer(String customerId) {
        return repository.findByCustomerId(customerId);
    }

    public List<Appointment> findByDateAfter(LocalDate date) {
        return repository.findByDateAfter(date.toString());
    }

    // İşlem notlarını ve ödeme verilerini koruyarak yalnızca formdaki alanları değiştir.
    public Appointment saveAppointment(String id, AppointmentForm form) {
        Appointment item = id == null ? new Appointment() : getAppointmentById(id);
        if (id == null) {
            item.setId("RND-" + SalonService.today().getYear() + "-" + UUID.randomUUID());
            item.setContact("SMS");
        }
        ObjectNode value = mapper.valueToTree(item);
        value
                .put("customerId", form.customerId()).put("employeeId", form.employeeId())
                .put("serviceId", form.serviceId()).put("date", form.date()).put("time", form.time())
                .put("status", form.status()).put("note", form.note() == null ? "" : form.note());
        var change = new ChangeRequest.Change("appointments", item.getId(), "upsert", value);
        // SalonService kilit altında sürümü doğrular ve kaydedilen veriyi döndürür.
        ObjectNode saved = salon.save(new ChangeRequest(form.revision(), List.of(change)));
        return mapper.convertValue(EntityCatalog.find(saved, "appointments", item.getId()), Appointment.class);
    }

    public void deleteAppointment(String id, long revision) {
        if (!repository.existsById(id)) {
            throw new DomainException("Randevu bulunamadı.", HttpStatus.NOT_FOUND);
        }
        var change = new ChangeRequest.Change("appointments", id, "delete", null);
        salon.save(new ChangeRequest(revision, List.of(change)));
    }
}
