package com.lumiere.salon;

import com.fasterxml.jackson.databind.*;
import com.fasterxml.jackson.databind.node.*;
import java.util.*;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Component;

/** Maps UI record names to separate typed entities and Spring Data repositories. */
@Component
public class EntityCatalog {
    private record Entry(Class<? extends BaseEntity> type, JpaRepository repository) {}
    private final Map<String, Entry> entries = new LinkedHashMap<>();
    private final ObjectMapper mapper;
    public static final List<String> COLLECTIONS = List.of("customers", "employees", "services", "products", "campaigns", "appointments", "payments", "reviews");

    public EntityCatalog(ObjectMapper mapper, CustomerRepository customers, EmployeeRepository employees,
            TreatmentRepository services, ProductRepository products, CampaignRepository campaigns,
            AppointmentRepository appointments, PaymentRepository payments, ReviewRepository reviews,
            ProfileRepository profiles, FavoriteRepository favorites, SalonSettingsRepository settings) {
        this.mapper = mapper;
        entries.put("customers", new Entry(Customer.class, customers));
        entries.put("employees", new Entry(Employee.class, employees));
        entries.put("services", new Entry(Treatment.class, services));
        entries.put("products", new Entry(Product.class, products));
        entries.put("campaigns", new Entry(Campaign.class, campaigns));
        entries.put("appointments", new Entry(Appointment.class, appointments));
        entries.put("payments", new Entry(Payment.class, payments));
        entries.put("reviews", new Entry(Review.class, reviews));
        entries.put("profiles", new Entry(Profile.class, profiles));
        entries.put("favorites", new Entry(Favorite.class, favorites));
        entries.put("settings", new Entry(SalonSettings.class, settings));
    }

    public ObjectNode read() {
        ObjectNode state = mapper.createObjectNode(); state.put("version", 1);
        for (String key : COLLECTIONS) state.set(key, mapper.valueToTree(entries.get(key).repository.findAll(Sort.by("id"))));
        ObjectNode profiles = state.putObject("profiles");
        for (Object item : entries.get("profiles").repository.findAll()) {
            ObjectNode node = mapper.valueToTree(item); String id = node.remove("id").asText(); profiles.set(id, node);
        }
        state.putArray("favorites"); state.putArray("favoriteExperts");
        ObjectNode allFavorites = state.putObject("customerFavorites");
        for (Object item : entries.get("favorites").repository.findAll(Sort.by("id"))) {
            Favorite favorite = (Favorite) item;
            ObjectNode own = allFavorites.withObject(favorite.getCustomerId());
            own.withArray(favorite.getType().equals("service") ? "services" : "experts").add(favorite.getTargetId());
        }
        state.set("favorites", allFavorites.path("M001").path("services").isArray() ? allFavorites.path("M001").path("services").deepCopy() : mapper.createArrayNode());
        state.set("favoriteExperts", allFavorites.path("M001").path("experts").isArray() ? allFavorites.path("M001").path("experts").deepCopy() : mapper.createArrayNode());
        SalonSettings settings = (SalonSettings) entries.get("settings").repository.findById("salon").orElseThrow();
        ObjectNode settingsNode = mapper.valueToTree(settings); settingsNode.remove(List.of("id", "revision"));
        state.set("settings", settingsNode); state.put("revision", settings.getRevision());
        return state;
    }

    @SuppressWarnings("unchecked")
    public void save(String collection, ObjectNode node) {
        Entry entry = entries.get(collection);
        try {
            Object existing = entry.repository.findById(node.path("id").asText()).orElse(null);
            Object entity = existing == null ? mapper.treeToValue(node, entry.type)
                    : mapper.readerForUpdating(existing).readValue(node.traverse(mapper));
            entry.repository.save(entity);
        } catch (java.io.IOException e) { throw new DomainException("Kayıt alanlarını ve veri türlerini kontrol edin: " + collection); }
    }

    public void saveChanges(ObjectNode previous, ObjectNode next) {
        // Remove dependants first, then write parent rows before their references.
        for (String key : List.of("reviews", "payments", "appointments", "campaigns", "services", "products", "employees", "customers")) {
            Set<String> nextIds = new HashSet<>(); next.withArray(key).forEach(n -> nextIds.add(n.path("id").asText()));
            previous.withArray(key).forEach(n -> { if (!nextIds.contains(n.path("id").asText())) entries.get(key).repository.deleteById(n.path("id").asText()); });
            entries.get(key).repository.flush();
        }
        for (String key : COLLECTIONS) {
            for (JsonNode node : next.withArray(key)) {
                JsonNode old = find(previous, key, node.path("id").asText());
                if (!node.equals(old)) save(key, (ObjectNode) node);
            }
            entries.get(key).repository.flush();
        }
        next.withObject("profiles").properties().forEach(entry -> {
            ObjectNode node = entry.getValue().deepCopy(); node.put("id", entry.getKey()); save("profiles", node);
        });
        Set<String> existingFavorites = new HashSet<>(), desiredFavorites = new HashSet<>();
        for (Object item : entries.get("favorites").repository.findAll()) existingFavorites.add(((Favorite) item).getId());
        ObjectNode allFavorites = next.withObject("customerFavorites");
        if (allFavorites.isEmpty() && (next.withArray("favorites").size() > 0 || next.withArray("favoriteExperts").size() > 0)) {
            allFavorites.withObject("M001").set("services", next.withArray("favorites").deepCopy());
            allFavorites.withObject("M001").set("experts", next.withArray("favoriteExperts").deepCopy());
        }
        allFavorites.properties().forEach(owner -> {
            for (String key : List.of("services", "experts")) for (JsonNode target : owner.getValue().path(key)) {
                String id = "FAV-" + UUID.nameUUIDFromBytes((owner.getKey() + ":" + key + ":" + target.asText()).getBytes(java.nio.charset.StandardCharsets.UTF_8));
                desiredFavorites.add(id); if (existingFavorites.contains(id)) continue;
                ObjectNode node = mapper.createObjectNode(); node.put("id", id); node.put("customerId", owner.getKey());
                node.put("type", key.equals("services") ? "service" : "expert"); node.put("targetId", target.asText()); save("favorites", node);
            }
        });
        for (String id : existingFavorites) if (!desiredFavorites.contains(id)) entries.get("favorites").repository.deleteById(id);
        entries.get("favorites").repository.flush();
    }

    public void clearRecords() {
        for (String key : List.of("favorites", "reviews", "payments", "appointments", "campaigns", "services", "products", "employees", "customers", "profiles")) {
            entries.get(key).repository.deleteAllInBatch(); entries.get(key).repository.flush();
        }
    }

    public static ObjectNode find(ObjectNode state, String collection, String id) {
        for (JsonNode node : state.withArray(collection)) if (node.path("id").asText().equals(id)) return (ObjectNode) node;
        return null;
    }
}
