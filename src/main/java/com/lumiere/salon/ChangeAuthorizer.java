package com.lumiere.salon;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

@Component
public class ChangeAuthorizer {
    private static final Set<String> PROFILE = Set.of("firstName", "lastName", "email", "phone", "sms", "emailNotice");
    private static final Set<String> PROCESS = Set.of("status", "processNote", "preferences", "products", "completionNote", "nextSuggestion");
    private static final Set<String> CUSTOMER_SCHEDULE = Set.of("date", "time", "status", "price", "discount", "reminder");
    public void check(UserAccount actor, ObjectNode state, ChangeRequest.Change change) {
        String collection = change.collection(); JsonNode value = change.value();
        if (collection.equals("profiles")) {
            if (!change.id().equals(actor.getId()) || !change.operation().equals("upsert")) forbidden();
            JsonNode before = state.path("profiles").path(actor.getId()); fields(before, value, PROFILE);
            if (value == null || value.path("firstName").asText().isBlank() || value.path("lastName").asText().isBlank())
                throw new DomainException("Ad ve soyad boş bırakılamaz.");
            return;
        }
        if (actor.getRole().equals("admin")) {
            if (!EntityCatalog.COLLECTIONS.contains(collection) && !collection.equals("settings")) forbidden();
            return;
        }
        if (actor.getRole().equals("customer")) {
            if (Set.of("favorites", "favoriteExperts").contains(collection)) return;
            if (collection.equals("reviews")) {
                if (!change.operation().equals("upsert") || value == null) forbidden();
                JsonNode old = EntityCatalog.find(state, "reviews", change.id());
                String appointmentId = value.path("appointmentId").asText();
                if (old != null && !old.path("appointmentId").asText().equals(appointmentId)) forbidden();
                JsonNode appointment = EntityCatalog.find(state, "appointments", appointmentId);
                if (appointment == null || !appointment.path("customerId").asText().equals(actor.getPersonId())) forbidden();
                return;
            }
            if (!collection.equals("appointments") || !change.operation().equals("upsert") || value == null) forbidden();
            JsonNode old = EntityCatalog.find(state, "appointments", change.id());
            if (!value.path("customerId").asText().equals(actor.getPersonId())) forbidden();
            if (old == null) {
                if (!value.path("status").asText().equals("Onay Bekliyor") || value.path("reminder").asBoolean()) forbidden();
                for (String key : List.of("processNote", "preferences", "products", "completionNote", "nextSuggestion")) if (!value.path(key).asText().isEmpty()) forbidden();
            } else {
                if (!old.path("customerId").asText().equals(actor.getPersonId())) forbidden();
                if (!Set.of("Onay Bekliyor", "Onaylandı", "Müşteri Bekleniyor").contains(old.path("status").asText())
                        || old.path("date").asText().compareTo(SalonService.today().toString()) < 0) forbidden();
                fields(old, value, CUSTOMER_SCHEDULE);
                if (value.path("reminder").asBoolean() && !old.path("reminder").asBoolean()) forbidden();
                boolean moved = !old.path("date").equals(value.path("date")) || !old.path("time").equals(value.path("time"));
                if (!(value.path("status").asText().equals("İptal Edildi") || (moved && value.path("status").asText().equals("Onay Bekliyor"))
                        || value.path("status").equals(old.path("status")))) forbidden();
            }
            return;
        }
        if (actor.getRole().equals("employee")) {
            if (!collection.equals("appointments") || !change.operation().equals("upsert") || value == null) forbidden();
            JsonNode old = EntityCatalog.find(state, "appointments", change.id());
            if (old == null || !old.path("employeeId").asText().equals(actor.getPersonId())) forbidden();
            fields(old, value, PROCESS);
            String next = value.path("status").asText(), previous = old.path("status").asText();
            if (!next.equals(previous) && (Set.of("Tamamlandı", "İptal Edildi").contains(previous)
                    || !Set.of("Onaylandı", "Müşteri Bekleniyor", "İşlem Başladı", "İşlem Tamamlandı").contains(next))) forbidden();
            return;
        }
        forbidden();
    }

    private void fields(JsonNode old, JsonNode next, Set<String> allowed) {
        if (old == null || next == null || !next.isObject()) forbidden();
        Set<String> keys = new HashSet<>(); old.fieldNames().forEachRemaining(keys::add); next.fieldNames().forEachRemaining(keys::add);
        for (String key : keys) if (!allowed.contains(key) && !equivalent(old.get(key), next.get(key))) forbidden();
    }
    private boolean equivalent(JsonNode a, JsonNode b) {
        if (a != null && b != null && a.isNumber() && b.isNumber()) return a.decimalValue().compareTo(b.decimalValue()) == 0;
        return Objects.equals(a, b);
    }
    private void forbidden() { throw new DomainException("Bu kayıt veya alan üzerinde işlem yetkiniz yok.", HttpStatus.FORBIDDEN); }
}
