package com.lumiere.salon;

import com.fasterxml.jackson.databind.*;
import com.fasterxml.jackson.databind.node.*;
import java.math.*;
import java.time.*;
import java.time.format.DateTimeParseException;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Business rules are enforced here even if a request bypasses browser validation. */
@Service
public class SalonService {
    public static final List<String> STATUSES = List.of("Onay Bekliyor", "Onaylandı", "Müşteri Bekleniyor", "İşlem Başladı", "İşlem Tamamlandı", "Tamamlandı", "İptal Edildi");
    private final EntityCatalog catalog;
    private final SalonSettingsRepository settings;
    private final ObjectMapper mapper;
    private final UserAccountRepository accounts;
    private final CurrentActor actors;
    private final ChangeAuthorizer authorizer;
    private final MailDeliveryService mail;
    public SalonService(EntityCatalog catalog, SalonSettingsRepository settings, ObjectMapper mapper,
            UserAccountRepository accounts, CurrentActor actors, ChangeAuthorizer authorizer, MailDeliveryService mail) {
        this.catalog = catalog; this.settings = settings; this.mapper = mapper;
        this.accounts = accounts; this.actors = actors; this.authorizer = authorizer; this.mail = mail;
    }
    public static LocalDate today() { return LocalDate.now(ZoneId.of("Europe/Istanbul")); }
    public static DomainException stale() { return new DomainException("Kayıtlar başka bir pencerede değişti. Güncel bilgiler yüklendi; işlemi yeniden deneyin.", HttpStatus.CONFLICT); }

    @Transactional
    public ObjectNode state() { settings.lockSettings(); return catalog.read(); }

    @Transactional
    public ObjectNode visibleState() { return visible(state(), actors.optional()); }

    private ObjectNode visible(ObjectNode source, UserAccount account) {
        ObjectNode state = source.deepCopy();
        ObjectNode profiles = mapper.createObjectNode();
        if (account == null) {
            for (String key : List.of("customers", "appointments", "payments", "reviews", "products")) state.putArray(key);
            for (String key : List.of("employees", "services", "campaigns")) {
                ArrayNode active = mapper.createArrayNode(); for (JsonNode row : state.withArray(key)) if (text(row, "status").equals("Aktif")) active.add(row);
                state.set(key, active);
            }
        } else {
            JsonNode ownProfile = state.path("profiles").path(account.getId()); profiles.set(account.getRole(), ownProfile.deepCopy());
            ObjectNode user = state.putObject("currentUser"); user.put("id", account.getId()); user.put("role", account.getRole());
            user.put("personId", account.getPersonId()); user.put("email", account.getEmail()); user.put("image", ownProfile.path("image").asText());
            if (!account.getRole().equals("admin")) {
                String ref = account.getRole().equals("customer") ? "customerId" : "employeeId";
                ArrayNode appointments = mapper.createArrayNode(); Set<String> appointmentIds = new HashSet<>(), customerIds = new HashSet<>();
                if (account.getRole().equals("customer")) customerIds.add(account.getPersonId());
                for (JsonNode row : state.withArray("appointments")) if (text(row, ref).equals(account.getPersonId())) {
                    appointments.add(row); appointmentIds.add(text(row, "id")); customerIds.add(text(row, "customerId"));
                }
                state.set("appointments", appointments);
                for (String key : List.of("payments", "reviews")) {
                    ArrayNode allowed = mapper.createArrayNode(); for (JsonNode row : state.withArray(key)) if (appointmentIds.contains(text(row, "appointmentId"))) allowed.add(row);
                    state.set(key, allowed);
                }
                ArrayNode customers = mapper.createArrayNode(); for (JsonNode row : state.withArray("customers")) if (customerIds.contains(text(row, "id"))) customers.add(row);
                state.set("customers", customers); state.putArray("products");
            }
        }
        // Public catalog data must not expose staff contact details.
        if (account == null || !account.getRole().equals("admin")) for (JsonNode row : state.withArray("employees"))
            if (account == null || !text(row, "id").equals(account.getPersonId()) || !account.getRole().equals("employee")) {
                ((ObjectNode) row).put("email", ""); ((ObjectNode) row).put("phone", "");
            }
        JsonNode ownFavorites = account != null && account.getRole().equals("customer") ? source.path("customerFavorites").path(account.getPersonId()) : mapper.createObjectNode();
        state.set("favorites", ownFavorites.path("services").isArray() ? ownFavorites.path("services").deepCopy() : mapper.createArrayNode());
        state.set("favoriteExperts", ownFavorites.path("experts").isArray() ? ownFavorites.path("experts").deepCopy() : mapper.createArrayNode());
        state.set("profiles", profiles); state.remove("customerFavorites"); return state;
    }

    @Transactional
    public ObjectNode save(ChangeRequest request) {
        UserAccount actor = actors.require();
        SalonSettings lock = lockRevision(request.revision());
        persistChanges(actor, lock, catalog.read(), request.changes());
        return visible(catalog.read(), actor);
    }

    @Transactional
    public String book(BookingForm form) {
        UserAccount actor = actors.require();
        SalonSettings lock = lockRevision(form.revision());
        ObjectNode previous = catalog.read();
        String id = "RND-" + today().getYear() + "-" + UUID.randomUUID().toString().replace("-", "").substring(0, 12).toUpperCase(Locale.ROOT);
        ObjectNode appointment = mapper.createObjectNode()
                .put("customerId", actor.getPersonId())
                .put("serviceId", form.serviceId()).put("employeeId", form.employeeId())
                .put("date", form.date()).put("time", form.time())
                .put("note", Objects.toString(form.note(), "").trim())
                .put("contact", form.contact()).put("code", Objects.toString(form.code(), ""))
                .put("status", STATUSES.getFirst()).put("reminder", false);
        if (EntityCatalog.find(previous, "appointments", id) != null) throw new DomainException("Randevu numarası oluşturulamadı. Tekrar deneyin.");
        persistChanges(actor, lock, previous, List.of(new ChangeRequest.Change("appointments", id, "upsert", appointment)));
        return id;
    }

    @Transactional
    public void reschedule(String id, BookingForm.Schedule form) {
        UserAccount actor = actors.require();
        SalonSettings lock = lockRevision(form.revision());
        ObjectNode previous = catalog.read();
        JsonNode current = EntityCatalog.find(previous, "appointments", id);
        if (current == null || !actor.getPersonId().equals(text(current, "customerId"))) {
            throw new DomainException("Randevu bulunamadı.", HttpStatus.NOT_FOUND);
        }
        ObjectNode appointment = (ObjectNode) current.deepCopy();
        if (!form.date().equals(text(appointment, "date")) || !form.time().equals(text(appointment, "time"))) {
            appointment.put("date", form.date()).put("time", form.time())
                    .put("status", STATUSES.getFirst()).put("reminder", false);
        }
        persistChanges(actor, lock, previous, List.of(new ChangeRequest.Change("appointments", id, "upsert", appointment)));
    }

    private SalonSettings lockRevision(long revision) {
        SalonSettings lock = settings.lockSettings();
        if (lock.getRevision() != revision) throw stale();
        return lock;
    }

    private void persistChanges(UserAccount actor, SalonSettings lock, ObjectNode previous, List<ChangeRequest.Change> changes) {
        ObjectNode next = previous.deepCopy();
        for (ChangeRequest.Change change : changes) {
            authorizer.check(actor, previous, change);
            if (change.operation().equals("delete") && Set.of("customers", "employees").contains(change.collection()) &&
                    accounts.findByRoleAndPersonId(change.collection().equals("customers") ? "customer" : "employee", change.id()).isPresent())
                fail("Kullanıcı hesabına bağlı bu kayıt silinemez; pasife alabilirsiniz.");
            apply(next, change, actor);
        }
        syncProfiles(previous, next);
        normalizeAppointments(previous, next);
        normalizePayments(previous, next);
        validate(previous, next);
        deliverReminders(previous, next);
        catalog.saveChanges(previous, next);
        ObjectNode config = next.withObject("settings").deepCopy();
        config.put("id", "salon"); config.put("revision", lock.getRevision() + 1);
        catalog.save("settings", config); settings.flush();
    }

    private void apply(ObjectNode state, ChangeRequest.Change change, UserAccount actor) {
        String collection = change.collection(), id = change.id();
        if (!id.matches("[A-Za-z0-9:_-]{1,100}")) fail("Geçersiz kayıt kimliği.");
        if (collection.equals("settings")) {
            if (!id.equals("salon") || !change.operation().equals("upsert") || change.value() == null || !change.value().isObject()) fail("Geçersiz salon ayarları.");
            state.set("settings", change.value().deepCopy()); return;
        }
        if (collection.equals("profiles")) {
            if (!accounts.existsById(id) || !change.operation().equals("upsert") || change.value() == null || !change.value().isObject()) fail("Geçersiz profil.");
            state.withObject("profiles").set(id, change.value().deepCopy()); return;
        }
        if (Set.of("favorites", "favoriteExperts").contains(collection)) {
            String key = collection.equals("favorites") ? "services" : "experts";
            ArrayNode array = state.withObject("customerFavorites").withObject(actor.getPersonId()).withArray(key);
            for (int i = array.size() - 1; i >= 0; i--) if (array.get(i).asText().equals(id)) array.remove(i);
            if (change.operation().equals("upsert")) array.add(id);
            return;
        }
        if (!EntityCatalog.COLLECTIONS.contains(collection)) fail("Bu kayıt türü düzenlenemez.");
        ArrayNode array = state.withArray(collection);
        for (int i = array.size() - 1; i >= 0; i--) if (array.get(i).path("id").asText().equals(id)) array.remove(i);
        if (change.operation().equals("upsert")) {
            if (change.value() == null || !change.value().isObject()) fail("Kayıt alanları eksik.");
            ObjectNode value = change.value().deepCopy(); value.put("id", id); array.add(value);
        }
    }

    private void syncProfiles(ObjectNode old, ObjectNode state) {
        for (UserAccount account : accounts.findAll()) {
            ObjectNode profile = state.withObject("profiles").withObject(account.getId());
            if (!account.getRole().equals("admin")) {
            String collection = account.getRole().equals("customer") ? "customers" : "employees";
            ObjectNode person = require(state, collection, account.getPersonId());
            if (!profile.equals(old.path("profiles").path(account.getId()))) {
                person.put("name", text(profile, "firstName").trim() + " " + text(profile, "lastName").trim());
                person.put("email", text(profile, "email")); person.put("phone", text(profile, "phone"));
            } else if (!person.equals(EntityCatalog.find(old, collection, account.getPersonId()))) {
                String name = text(person, "name").trim(); int split = name.lastIndexOf(' ');
                profile.put("firstName", split < 0 ? name : name.substring(0, split)); profile.put("lastName", split < 0 ? "" : name.substring(split + 1));
                profile.put("email", text(person, "email")); profile.put("phone", text(person, "phone"));
            }
            }
            String email = text(profile, "email").trim().toLowerCase(Locale.ROOT); profile.put("email", email);
            accounts.findByEmailIgnoreCase(email).ifPresent(other -> {
                if (!other.getId().equals(account.getId())) fail("Bu e-posta başka bir kullanıcı hesabında kullanılıyor.");
            });
            if (!account.getEmail().equals(email)) { account.setEmail(email); accounts.save(account); }
        }
    }

    private void deliverReminders(ObjectNode previous, ObjectNode next) {
        for (JsonNode row : next.withArray("appointments")) {
            JsonNode old = EntityCatalog.find(previous, "appointments", text(row, "id"));
            if (!row.path("reminder").asBoolean() || (old != null && old.path("reminder").asBoolean())) continue;
            if (Set.of("Tamamlandı", "İptal Edildi", "İşlem Tamamlandı").contains(text(row, "status")) || text(row, "date").compareTo(today().toString()) < 0)
                fail("Hatırlatma yalnızca yaklaşan aktif randevular için gönderilebilir.");
            ObjectNode customer = require(next, "customers", text(row, "customerId"));
            accounts.findByRoleAndPersonId("customer", text(row, "customerId")).ifPresent(account -> {
                if (!next.path("profiles").path(account.getId()).path("emailNotice").asBoolean())
                    fail("Müşterinin e-posta bildirim tercihi kapalı.");
            });
            String service = text(require(next, "services", text(row, "serviceId")), "name");
            mail.deliver(text(customer, "email"), "Lumière randevu hatırlatması", "Merhaba " + text(customer, "name") + ",\n"
                    + text(row, "date") + " tarihinde " + text(row, "time") + " saatindeki " + service + " randevunuzu hatırlatırız.\n"
                    + "Randevu no: " + text(row, "id") + "\nSalon: " + text(next.path("settings"), "phone"));
        }
    }

    private void normalizeAppointments(ObjectNode old, ObjectNode state) {
        for (JsonNode value : state.withArray("appointments")) {
            ObjectNode appointment = (ObjectNode) value, before = EntityCatalog.find(old, "appointments", text(value, "id"));
            if (appointment.equals(before)) continue;
            ObjectNode service = require(state, "services", text(value, "serviceId"));
            boolean changedService = before == null || !text(before, "serviceId").equals(text(value, "serviceId"));
            BigDecimal base = changedService ? decimal(service, "price") : decimal(before, "price").add(decimal(before, "discount"));
            String code = text(value, "code").trim().toUpperCase(Locale.forLanguageTag("tr-TR"));
            if (before != null && changedService) code = "";
            boolean reprice = changedService || !text(before, "date").equals(text(value, "date"))
                    || !text(before, "code").equalsIgnoreCase(code);
            BigDecimal discount = reprice ? discount(state, code, text(value, "serviceId"), text(value, "date"), base)
                    : decimal(before, "discount");
            appointment.put("duration", changedService ? service.path("duration").asInt() : before.path("duration").asInt());
            appointment.put("price", base.subtract(discount)); appointment.put("discount", discount); appointment.put("code", code);
            appointment.put("created", before == null ? today().toString() : text(before, "created"));
            if (before != null && hasPaidHistory(old, text(value, "id")) &&
                    (changedService || decimal(appointment, "price").compareTo(decimal(before, "price")) != 0)) fail("Ödeme geçmişi bulunan randevunun hizmeti veya tutarı değiştirilemez.");
            if (text(value, "status").equals("İptal Edildi")) appointment.put("reminder", false);
            boolean scheduleChanged = before == null || List.of("employeeId", "customerId", "serviceId", "date", "time").stream().anyMatch(key -> !Objects.equals(before.get(key), value.get(key)));
            boolean reopening = before != null && text(before, "status").equals("İptal Edildi") && !text(value, "status").equals("İptal Edildi");
            if ((scheduleChanged || reopening) && !text(value, "status").equals("İptal Edildi")) validateSchedule(state, appointment);
        }
    }

    private BigDecimal discount(ObjectNode state, String code, String serviceId, String date, BigDecimal price) {
        if (code.isEmpty()) return BigDecimal.ZERO;
        for (JsonNode campaign : state.withArray("campaigns")) {
            if (text(campaign, "code").equalsIgnoreCase(code) && text(campaign, "status").equals("Aktif") &&
                    text(campaign, "start").compareTo(date) <= 0 && text(campaign, "end").compareTo(date) >= 0 && includes(campaign.path("services"), serviceId)) {
                BigDecimal amount = text(campaign, "type").equals("Yüzde") ? price.multiply(decimal(campaign, "value")).divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP) : decimal(campaign, "value");
                return amount.min(price);
            }
        }
        return BigDecimal.ZERO;
    }

    private void normalizePayments(ObjectNode old, ObjectNode state) {
        for (JsonNode value : old.withArray("payments")) if (EntityCatalog.find(state, "payments", text(value, "id")) == null) fail("Ödeme geçmişi silinemez.");
        for (JsonNode appointment : state.withArray("appointments")) {
            String id = text(appointment, "id"); ObjectNode payment = null;
            for (JsonNode candidate : state.withArray("payments")) if (text(candidate, "appointmentId").equals(id)) {
                if (payment != null) fail("Bir randevuya yalnızca bir ödeme kaydı bağlanabilir."); payment = (ObjectNode) candidate;
            }
            if (payment == null && text(appointment, "status").equals("Tamamlandı")) {
                payment = state.withArray("payments").addObject(); payment.put("id", "ODM-" + UUID.randomUUID());
                payment.put("appointmentId", id); payment.put("method", "Belirtilmedi"); payment.put("date", ""); payment.put("status", "Bekliyor");
            }
            if (payment != null) {
                ObjectNode before = EntityCatalog.find(old, "appointments", id);
                if (text(appointment, "status").equals("İptal Edildi") && text(payment, "status").equals("Bekliyor")) payment.put("status", "İptal Edildi");
                if (before != null && text(before, "status").equals("İptal Edildi") && !text(appointment, "status").equals("İptal Edildi") && text(payment, "status").equals("İptal Edildi")) payment.put("status", "Bekliyor");
                payment.put("amount", decimal(appointment, "price"));
            }
        }
    }

    private void validateSchedule(ObjectNode state, ObjectNode appointment) {
        LocalDate date = date(text(appointment, "date"));
        ObjectNode employee = require(state, "employees", text(appointment, "employeeId")), service = require(state, "services", text(appointment, "serviceId"));
        if (!text(employee, "status").equals("Aktif") || !text(service, "status").equals("Aktif") || !text(require(state, "customers", text(appointment, "customerId")), "status").equals("Aktif")) fail("Randevu için aktif müşteri, hizmet ve uzman seçin.");
        if (!includes(service.path("experts"), text(appointment, "employeeId"))) fail("Seçilen uzman bu hizmete atanamaz.");
        int start = minutes(text(appointment, "time")), duration = appointment.path("duration").asInt();
        if (date.isBefore(today()) || date.getDayOfWeek() == DayOfWeek.SUNDAY || (date.equals(today()) && start <= LocalTime.now(ZoneId.of("Europe/Istanbul")).getHour() * 60 + LocalTime.now(ZoneId.of("Europe/Istanbul")).getMinute())) fail("Geçmiş tarih/saat veya pazar günü için randevu oluşturulamaz.");
        if (start < minutes(text(state.path("settings"), "opening")) || start + duration > minutes(text(state.path("settings"), "closing"))) fail("Randevu salonun çalışma saatleri dışında kalıyor.");
        for (JsonNode other : state.withArray("appointments")) if (!other.path("id").equals(appointment.path("id")) &&
                other.path("employeeId").equals(appointment.path("employeeId")) && other.path("date").equals(appointment.path("date")) && !text(other, "status").equals("İptal Edildi") &&
                start < minutes(text(other, "time")) + other.path("duration").asInt() && start + duration > minutes(text(other, "time"))) fail("Uzmanın seçilen saatte başka bir randevusu var.");
    }

    private void validate(ObjectNode old, ObjectNode state) {
        for (String collection : EntityCatalog.COLLECTIONS) {
            Set<String> ids = new HashSet<>();
            for (JsonNode node : state.withArray(collection)) {
                if (!node.isObject() || !ids.add(text(node, "id"))) fail("Kayıt kimlikleri benzersiz olmalı.");
                node.properties().forEach(field -> { if (field.getValue().isTextual() && field.getValue().asText().length() > 2000) fail("Bir metin alanı çok uzun."); });
            }
        }
        for (String collection : List.of("customers", "employees")) {
            Set<String> emails = new HashSet<>();
            for (JsonNode person : state.withArray(collection)) {
                required(person, "name", "email", "phone", "status"); person(person);
                if (!emails.add(text(person, "email").toLowerCase(Locale.ROOT))) fail("Bu e-posta adresi zaten kayıtlı.");
                active(person);
                if (collection.equals("customers")) date(text(person, "joined"));
                else { required(person, "specialty", "days"); list(person, "categories"); }
            }
        }
        for (JsonNode service : state.withArray("services")) {
            required(service, "name", "category", "description"); active(service); number(service, "price", 0, 10000000);
            int duration = service.path("duration").asInt(); if (!service.path("duration").isIntegralNumber() || duration < 15 || duration > 480 || duration % 15 != 0) fail("Hizmet süresi 15–480 dakika arasında, 15'in katı olmalı.");
            list(service, "experts"); if (service.path("experts").isEmpty()) fail("Hizmete en az bir uzman atayın.");
            service.path("experts").forEach(id -> require(state, "employees", id.asText()));
        }
        for (JsonNode product : state.withArray("products")) {
            required(product, "name", "category", "brand"); active(product); date(text(product, "expiry"));
            number(product, "stock", 0, 100000000); number(product, "minimum", 0, 100000000); number(product, "price", 0, 10000000);
            if (!product.path("stock").isIntegralNumber() || !product.path("minimum").isIntegralNumber()) fail("Stok adetleri tam sayı olmalı.");
        }
        Set<String> codes = new HashSet<>();
        for (JsonNode campaign : state.withArray("campaigns")) {
            required(campaign, "name", "code", "description"); active(campaign); date(text(campaign, "start")); date(text(campaign, "end"));
            String code = text(campaign, "code").replaceAll("\\s", "").toUpperCase(Locale.forLanguageTag("tr-TR")); ((ObjectNode) campaign).put("code", code);
            if (!codes.add(code) || text(campaign, "end").compareTo(text(campaign, "start")) < 0) fail("Kampanya kodu benzersiz ve tarih aralığı geçerli olmalı.");
            if (!Set.of("Yüzde", "Tutar").contains(text(campaign, "type"))) fail("Geçersiz indirim türü.");
            number(campaign, "value", 0.01, text(campaign, "type").equals("Yüzde") ? 100 : 10000000);
            list(campaign, "services"); if (campaign.path("services").isEmpty()) fail("Kampanya için en az bir hizmet seçin.");
            campaign.path("services").forEach(id -> require(state, "services", id.asText()));
        }
        for (JsonNode appointment : state.withArray("appointments")) {
            required(appointment, "customerId", "employeeId", "serviceId", "date", "time", "status");
            require(state, "customers", text(appointment, "customerId")); require(state, "employees", text(appointment, "employeeId")); require(state, "services", text(appointment, "serviceId"));
            date(text(appointment, "date")); minutes(text(appointment, "time")); date(text(appointment, "created"));
            if (!STATUSES.contains(text(appointment, "status"))) fail("Geçersiz randevu durumu.");
            number(appointment, "duration", 15, 480); number(appointment, "price", 0, 10000000);
        }
        Set<String> paymentAppointments = new HashSet<>();
        for (JsonNode payment : state.withArray("payments")) {
            ObjectNode appointment = require(state, "appointments", text(payment, "appointmentId"));
            if (!paymentAppointments.add(text(payment, "appointmentId"))) fail("Randevuya ait ödeme kaydı zaten var.");
            if (!Set.of("Ödendi", "Bekliyor", "İptal Edildi", "İade Edildi").contains(text(payment, "status")) || !Set.of("Nakit", "Kredi Kartı", "Havale", "Belirtilmedi").contains(text(payment, "method"))) fail("Geçersiz ödeme durumu veya türü.");
            ObjectNode before = EntityCatalog.find(old, "payments", text(payment, "id"));
            if (before != null && !text(before, "appointmentId").equals(text(payment, "appointmentId"))) fail("Ödeme başka bir randevuya taşınamaz.");
            if (before == null && !text(appointment, "status").equals("Tamamlandı")) fail("Ödeme kaydı yalnızca tamamlanan randevu için oluşturulur.");
            if (text(payment, "status").equals("Ödendi") || !text(payment, "date").isBlank()) date(text(payment, "date"));
        }
        Set<String> reviewAppointments = new HashSet<>();
        for (JsonNode review : state.withArray("reviews")) {
            ObjectNode appointment = require(state, "appointments", text(review, "appointmentId"));
            if (!review.equals(EntityCatalog.find(old, "reviews", text(review, "id"))) &&
                    !text(appointment, "status").equals("Tamamlandı")) fail("Yalnızca tamamlanan randevu değerlendirilebilir.");
            if (!reviewAppointments.add(text(review, "appointmentId"))) fail("Bu randevu için değerlendirme zaten var.");
            if (!review.path("stars").isIntegralNumber() || review.path("stars").asInt() < 1 || review.path("stars").asInt() > 5 || text(review, "comment").isBlank() || text(review, "comment").length() > 1000) fail("Değerlendirme için 1–5 yıldız ve en fazla 1000 karakter yorum girin.");
            date(text(review, "date"));
        }
        state.withObject("customerFavorites").properties().forEach(owner -> {
            require(state, "customers", owner.getKey());
            for (String key : List.of("services", "experts")) for (JsonNode id : owner.getValue().path(key)) require(state, key.equals("services") ? "services" : "employees", id.asText());
        });
        state.withObject("profiles").properties().forEach(entry -> { required(entry.getValue(), "firstName", "email", "phone"); person(entry.getValue()); });
        JsonNode config = state.path("settings"); required(config, "name", "address", "email", "phone", "opening", "closing", "days"); person(config);
        if (minutes(text(config, "closing")) - minutes(text(config, "opening")) < 60) fail("Salon en az bir saat açık olmalı.");
    }

    @Transactional
    public ArrayNode availability(String employeeId, String dateValue, String serviceId, String excludeId) {
        UserAccount actor = actors.require(); ObjectNode state = state();
        ObjectNode service = require(state, "services", serviceId), employee = require(state, "employees", employeeId);
        int duration = service.path("duration").asInt();
        if (excludeId != null && !excludeId.isBlank()) {
            ObjectNode appointment = require(state, "appointments", excludeId);
            if (!actor.getRole().equals("admin") && !(actor.getRole().equals("customer") && text(appointment, "customerId").equals(actor.getPersonId()))
                    && !(actor.getRole().equals("employee") && text(appointment, "employeeId").equals(actor.getPersonId())))
                throw new DomainException("Bu randevuya erişim yetkiniz yok.", HttpStatus.FORBIDDEN);
            if (text(appointment, "serviceId").equals(serviceId)) duration = appointment.path("duration").asInt();
        }
        LocalDate date = date(dateValue); ArrayNode slots = mapper.createArrayNode();
        int open = minutes(text(state.path("settings"), "opening")), close = minutes(text(state.path("settings"), "closing"));
        for (int start = open; start + duration <= close; start += 30) {
            boolean allowed = !date.isBefore(today()) && date.getDayOfWeek() != DayOfWeek.SUNDAY && text(employee, "status").equals("Aktif")
                    && text(service, "status").equals("Aktif") && includes(service.path("experts"), employeeId);
            if (date.equals(today()) && start <= LocalTime.now(ZoneId.of("Europe/Istanbul")).getHour() * 60 + LocalTime.now(ZoneId.of("Europe/Istanbul")).getMinute()) allowed = false;
            for (JsonNode other : state.withArray("appointments")) if (!text(other, "id").equals(excludeId) && text(other, "employeeId").equals(employeeId)
                    && text(other, "date").equals(dateValue) && !text(other, "status").equals("İptal Edildi")
                    && start < minutes(text(other, "time")) + other.path("duration").asInt() && start + duration > minutes(text(other, "time"))) allowed = false;
            slots.addObject().put("time", String.format(Locale.ROOT, "%02d:%02d", start / 60, start % 60)).put("available", allowed);
        }
        return slots;
    }

    private boolean hasPaidHistory(ObjectNode state, String id) {
        for (JsonNode payment : state.withArray("payments")) if (text(payment, "appointmentId").equals(id) && Set.of("Ödendi", "İade Edildi").contains(text(payment, "status"))) return true;
        return false;
    }
    private static void person(JsonNode node) {
        if (!text(node, "email").matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$") || !text(node, "phone").matches("\\+?[0-9\\s()\\-]{10,20}")) fail("Geçerli e-posta ve telefon girin.");
    }
    private static void active(JsonNode node) { if (!Set.of("Aktif", "Pasif").contains(text(node, "status"))) fail("Geçersiz kayıt durumu."); }
    private static void list(JsonNode node, String field) {
        if (!node.path(field).isArray()) fail("Geçersiz seçim listesi: " + field);
        Set<String> values = new HashSet<>(); for (JsonNode value : node.path(field)) if (!value.isTextual() || !values.add(value.asText())) fail("Seçim listesinde tekrar veya geçersiz değer var.");
    }
    private static void number(JsonNode node, String key, double min, double max) {
        if (!node.path(key).isNumber() || decimal(node, key).compareTo(BigDecimal.valueOf(min)) < 0 || decimal(node, key).compareTo(BigDecimal.valueOf(max)) > 0) fail("Geçersiz sayısal alan: " + key);
    }
    private static void required(JsonNode node, String... keys) {
        for (String key : keys) if (!node.path(key).isTextual() || text(node, key).isBlank() || text(node, key).length() > (Set.of("description", "address").contains(key) ? 2000 : 180)) fail("Zorunlu alanı kontrol edin: " + key);
    }
    private static ObjectNode require(ObjectNode state, String collection, String id) {
        ObjectNode record = EntityCatalog.find(state, collection, id);
        if (record == null) fail("İlişkili kayıt bulunamadı veya kullanımda olan bir kayıt silinmeye çalışıldı: " + collection);
        return record;
    }
    private static boolean includes(JsonNode array, String value) { for (JsonNode item : array) if (item.asText().equals(value)) return true; return false; }
    private static BigDecimal decimal(JsonNode node, String key) { return node.path(key).decimalValue(); }
    private static String text(JsonNode node, String key) { return node.path(key).asText(""); }
    private static LocalDate date(String value) {
        try { if (!value.matches("\\d{4}-\\d{2}-\\d{2}")) fail("Geçersiz tarih."); return LocalDate.parse(value); }
        catch (DateTimeParseException e) { throw new DomainException("Geçersiz tarih."); }
    }
    public static int minutes(String value) {
        if (!value.matches("(?:[01]\\d|2[0-3]):[0-5]\\d")) throw new DomainException("Geçersiz saat.");
        return Integer.parseInt(value.substring(0, 2)) * 60 + Integer.parseInt(value.substring(3));
    }
    private static void fail(String message) { throw new DomainException(message); }
}
