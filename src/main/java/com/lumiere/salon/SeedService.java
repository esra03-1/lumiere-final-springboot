package com.lumiere.salon;

import com.fasterxml.jackson.databind.*;
import com.fasterxml.jackson.databind.node.*;
import java.io.IOException;
import java.time.*;
import java.time.temporal.ChronoUnit;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.core.annotation.Order;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.beans.factory.annotation.Value;

@Service
@Order(0)
public class SeedService implements ApplicationRunner {
    private final ObjectMapper mapper;
    private final EntityCatalog catalog;
    private final SalonSettingsRepository settings;
    private final UserAccountRepository accounts;
    private final PasswordResetRepository resets;
    private final ApplicationEventPublisher events;
    private final boolean allowReset;
    public SeedService(ObjectMapper mapper, EntityCatalog catalog, SalonSettingsRepository settings, UserAccountRepository accounts,
            PasswordResetRepository resets, ApplicationEventPublisher events, @Value("${salon.allow-reset:false}") boolean allowReset) {
        this.mapper = mapper; this.catalog = catalog; this.settings = settings;
        this.accounts = accounts; this.resets = resets; this.events = events; this.allowReset = allowReset;
    }
    @Override @Transactional
    public void run(ApplicationArguments args) throws IOException {
        if (!settings.existsById("salon")) insert(0);
    }
    @Transactional
    public ObjectNode reset(long revision) throws IOException {
        if (!allowReset) throw new DomainException("Final sürümünde toplu veri sıfırlama kapalıdır.", org.springframework.http.HttpStatus.FORBIDDEN);
        SalonSettings locked = settings.lockSettings();
        if (locked.getRevision() != revision) throw SalonService.stale();
        resets.deleteAllInBatch(); accounts.deleteAllInBatch(); catalog.clearRecords(); insert(revision + 1);
        events.publishEvent(new AccountInitializer.ResetCompleted());
        return catalog.read();
    }
    private void insert(long revision) throws IOException {
        ObjectNode seed;
        try (var input = new ClassPathResource("demo/seed.json").getInputStream()) { seed = (ObjectNode) mapper.readTree(input); }
        long offset = ChronoUnit.DAYS.between(LocalDate.parse(seed.path("seedDate").asText()), SalonService.today());
        shift(seed, offset);
        // Keep the sample open-day schedules valid when seeded on another weekday.
        ArrayNode allocated = mapper.createArrayNode();
        for (JsonNode value : seed.withArray("appointments")) {
            ObjectNode appointment = (ObjectNode) value;
            if (!appointment.path("status").asText().equals("İptal Edildi")) {
                LocalDate date = LocalDate.parse(appointment.path("date").asText());
                while (date.getDayOfWeek() == DayOfWeek.SUNDAY || collision(allocated, appointment, date.toString())) date = date.minusDays(1);
                appointment.put("date", date.toString());
                if (appointment.path("created").asText().compareTo(date.toString()) > 0) appointment.put("created", date.toString());
            }
            allocated.add(appointment);
        }
        for (JsonNode payment : seed.withArray("payments")) if (!payment.path("date").asText().isEmpty()) {
            ((ObjectNode) payment).put("date", EntityCatalog.find(seed, "appointments", payment.path("appointmentId").asText()).path("date").asText());
        }
        ObjectNode empty = mapper.createObjectNode();
        for (String key : EntityCatalog.COLLECTIONS) empty.putArray(key);
        catalog.saveChanges(empty, seed);
        ObjectNode config = seed.withObject("settings").deepCopy(); config.put("id", "salon"); config.put("revision", revision);
        catalog.save("settings", config); settings.flush();
    }
    private boolean collision(ArrayNode allocated, JsonNode appointment, String date) {
        int start = SalonService.minutes(appointment.path("time").asText());
        for (JsonNode other : allocated) if (other.path("employeeId").equals(appointment.path("employeeId"))
                && other.path("date").asText().equals(date) && !other.path("status").asText().equals("İptal Edildi")
                && start < SalonService.minutes(other.path("time").asText()) + other.path("duration").asInt()
                && start + appointment.path("duration").asInt() > SalonService.minutes(other.path("time").asText())) return true;
        return false;
    }
    private void shift(JsonNode node, long offset) {
        if (node.isArray()) node.forEach(child -> shift(child, offset));
        else if (node.isObject()) node.properties().forEach(field -> {
            if (java.util.Set.of("date", "joined", "created", "start", "end").contains(field.getKey()) && !field.getValue().asText().isBlank()) {
                ((ObjectNode) node).put(field.getKey(), LocalDate.parse(field.getValue().asText()).plusDays(offset).toString());
            } else shift(field.getValue(), offset);
        });
    }
}
