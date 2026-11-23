package com.lumiere.salon;

import com.fasterxml.jackson.databind.*;
import com.fasterxml.jackson.databind.node.*;
import java.time.*;
import java.util.*;
import org.junit.jupiter.api.*;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import static org.hamcrest.Matchers.containsString;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class SalonWorkflowTest {
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper mapper;
    @Autowired SalonService salon;
    @Autowired SeedService seed;
    @Autowired AppointmentRepository appointments;
    @Autowired CustomerRepository customers;
    @Autowired PaymentRepository payments;
    @Autowired UserAccountRepository accounts;
    @Autowired AccountDetailsService users;
    private ObjectNode state;

    @BeforeEach void reset() throws Exception {
        state = seed.reset(salon.state().path("revision").asLong());
    }
    private ObjectNode change(String collection, String id, String operation, JsonNode value) {
        ObjectNode result = mapper.createObjectNode().put("collection", collection).put("id", id).put("operation", operation);
        if (value != null) result.set("value", value); return result;
    }
    private ObjectNode send(int status, ObjectNode... changes) throws Exception {
        ObjectNode request = mapper.createObjectNode().put("revision", state.path("revision").asLong());
        ArrayNode list = request.putArray("changes"); Arrays.stream(changes).forEach(list::add);
        String body = mvc.perform(post("/api/changes").with(user(users.loadUserByUsername("defne@example.com"))).with(csrf()).contentType(MediaType.APPLICATION_JSON).content(mapper.writeValueAsBytes(request)))
                .andExpect(status().is(status)).andReturn().getResponse().getContentAsString();
        ObjectNode result = (ObjectNode) mapper.readTree(body); if (status == 200) state = salon.state(); return result;
    }
    private ObjectNode record(String collection, String id) { return EntityCatalog.find(state, collection, id).deepCopy(); }
    private String futureDay() {
        LocalDate date = SalonService.today().plusDays(8); while (date.getDayOfWeek() == DayOfWeek.SUNDAY) date = date.plusDays(1);
        return date.toString();
    }
    private ObjectNode booking(String id, String time) {
        return mapper.createObjectNode().put("id", id).put("customerId", "M001").put("employeeId", "U001").put("serviceId", "H001")
                .put("date", futureDay()).put("time", time).put("duration", 1).put("price", 1).put("discount", 0).put("status", "Onay Bekliyor").put("code", "ISILTI15");
    }

    @Test void bookingUsesServerPricingAndIsStoredByJpa() throws Exception {
        send(200, change("appointments", "TEST-1", "upsert", booking("TEST-1", "09:00")));
        var saved = appointments.findById("TEST-1").orElseThrow();
        assertEquals(60, saved.getDuration()); assertEquals(0, saved.getPrice().compareTo(new java.math.BigDecimal("1275")));
        assertEquals(SalonService.today().toString(), saved.getCreated());
        mvc.perform(get("/api/state").with(user(users.loadUserByUsername("defne@example.com")))).andExpect(status().isOk()).andExpect(jsonPath("$.appointments[?(@.id == 'TEST-1')]").isNotEmpty());
    }

    @Test void completingBookingAfterCampaignDeactivationKeepsAgreedPrice() throws Exception {
        String id = "TEST-CAMPAIGN";
        send(200, change("appointments", id, "upsert", booking(id, "09:00")));
        ObjectNode campaign = null;
        for (JsonNode row : state.withArray("campaigns")) {
            if ("ISILTI15".equals(row.path("code").asText())) campaign = row.deepCopy();
        }
        assertNotNull(campaign);
        send(200, change("campaigns", campaign.path("id").asText(), "upsert", campaign.put("status", "Pasif")));
        send(200, change("appointments", id, "upsert", record("appointments", id).put("status", "Tamamlandı")));
        var saved = appointments.findById(id).orElseThrow();
        assertEquals(0, saved.getDiscount().compareTo(new java.math.BigDecimal("225")));
        assertEquals(0, saved.getPrice().compareTo(new java.math.BigDecimal("1275")));
        var payment = payments.findAll().stream().filter(p -> id.equals(p.getAppointmentId())).findFirst().orElseThrow();
        assertEquals(0, saved.getPrice().compareTo(payment.getAmount()));
    }

    private MockHttpServletRequestBuilder bookingForm() {
        return post("/customer/booking/save").with(user(users.loadUserByUsername("elif@example.com"))).with(csrf())
                .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                .param("serviceId", "H001").param("employeeId", "U001").param("date", futureDay()).param("time", "09:00")
                .param("contact", "SMS").param("code", "ISILTI15").param("note", "Form üzerinden")
                .param("revision", state.path("revision").asText());
    }

    @Test void customerMvcFormSavesAndReschedulesThroughTheSharedRules() throws Exception {
        var booking = mvc.perform(bookingForm().param("consent", "true").param("customerId", "M002").param("price", "1"))
                .andExpect(status().is3xxRedirection()).andExpect(redirectedUrl("/customer/booking")).andReturn();
        String id = (String) booking.getFlashMap().get("bookedAppointmentId");
        var saved = appointments.findById(id).orElseThrow();
        assertEquals("M001", saved.getCustomerId());
        assertEquals(0, saved.getPrice().compareTo(new java.math.BigDecimal("1275")));
        mvc.perform(get("/customer/booking").with(user(users.loadUserByUsername("elif@example.com"))).flashAttrs(booking.getFlashMap()))
                .andExpect(status().isOk()).andExpect(content().string(containsString("action=\"/customer/booking/save\"")))
                .andExpect(content().string(containsString(id)));

        LocalDate date = SalonService.today().plusDays(90);
        if (date.getDayOfWeek() == DayOfWeek.SUNDAY) date = date.plusDays(1);
        String revision = salon.state().path("revision").asText();
        mvc.perform(post("/customer/appointments/{id}/schedule", id).with(user(users.loadUserByUsername("zeynep@example.com"))).with(csrf())
                        .param("date", date.toString()).param("time", "10:00").param("revision", revision))
                .andExpect(status().is3xxRedirection()).andExpect(flash().attribute("scheduleError", "Randevu bulunamadı."));
        assertEquals(futureDay(), appointments.findById(id).orElseThrow().getDate());

        mvc.perform(post("/customer/appointments/{id}/schedule", id).with(user(users.loadUserByUsername("elif@example.com"))).with(csrf())
                        .param("date", date.toString()).param("time", "10:00").param("revision", revision).param("origin", "appointment-detail"))
                .andExpect(status().is3xxRedirection()).andExpect(redirectedUrl("/customer/appointment-detail?id=" + id))
                .andExpect(flash().attributeExists("scheduleNotice"));
        var moved = appointments.findById(id).orElseThrow();
        assertEquals(date.toString(), moved.getDate());
        assertEquals("10:00", moved.getTime());
        assertEquals(0, moved.getPrice().compareTo(new java.math.BigDecimal("1500")));
    }

    @Test void customerMvcFormPreservesInputWhenValidationOrAvailabilityFails() throws Exception {
        mvc.perform(bookingForm())
                .andExpect(status().isOk()).andExpect(view().name("customer-booking"))
                .andExpect(model().attributeHasFieldErrors("bookingForm", "consent"))
                .andExpect(content().string(containsString("Randevu bilgilerini onaylayın.")));
        send(200, change("appointments", "TEST-BUSY", "upsert", booking("TEST-BUSY", "09:00")));
        long count = appointments.count();
        mvc.perform(bookingForm().param("consent", "true"))
                .andExpect(status().isOk()).andExpect(view().name("customer-booking"))
                .andExpect(model().attributeHasErrors("bookingForm"))
                .andExpect(content().string(containsString("name=\"note\" value=\"Form &uuml;zerinden\"")))
                .andExpect(content().string(containsString("başka bir randevusu var.")));
        assertEquals(count, appointments.count());
    }
    @Test void overlappingAppointmentsRejectEntireTransaction() throws Exception {
        send(400, change("appointments", "TEST-1", "upsert", booking("TEST-1", "09:00")), change("appointments", "TEST-2", "upsert", booking("TEST-2", "09:30")));
        assertFalse(appointments.existsById("TEST-1")); assertFalse(appointments.existsById("TEST-2"));
    }
    @Test void durationBoundaryAndDifferentExpertsAreHandled() throws Exception {
        send(200, change("appointments", "TEST-1", "upsert", booking("TEST-1", "09:00")), change("appointments", "TEST-2", "upsert", booking("TEST-2", "10:00")));
        ObjectNode manicure = booking("TEST-3", "09:00").put("serviceId", "H002").put("employeeId", "U002").put("code", "BAKIM100");
        send(200, change("appointments", "TEST-3", "upsert", manicure));
        assertEquals(45, appointments.findById("TEST-3").orElseThrow().getDuration());
    }
    @Test void closedPastInvalidAndIneligibleSchedulesAreRejected() throws Exception {
        List<ObjectNode> invalid = List.of(booking("TEST", "18:30"), booking("TEST", "10:99"), booking("TEST", "10:00").put("date", "2027-02-31"),
                booking("TEST", "10:00").put("date", SalonService.today().minusDays(1).toString()),
                booking("TEST", "10:00").put("date", "2027-01-03"), booking("TEST", "10:00").put("employeeId", "U002"));
        for (ObjectNode value : invalid) send(400, change("appointments", "TEST", "upsert", value));
        assertFalse(appointments.existsById("TEST"));
    }
    @Test void rescheduleRecomputesExpiredCampaign() throws Exception {
        send(200, change("appointments", "TEST-1", "upsert", booking("TEST-1", "09:00")));
        LocalDate far = SalonService.today().plusDays(90); if (far.getDayOfWeek() == DayOfWeek.SUNDAY) far = far.plusDays(1);
        send(200, change("appointments", "TEST-1", "upsert", record("appointments", "TEST-1").put("date", far.toString())));
        assertEquals(0, appointments.findById("TEST-1").orElseThrow().getPrice().compareTo(new java.math.BigDecimal("1500")));
    }
    @Test void completionCreatesOnePaymentAndCancellationReopeningKeepItConsistent() throws Exception {
        send(200, change("appointments", "TEST-1", "upsert", booking("TEST-1", "09:00")));
        send(200, change("appointments", "TEST-1", "upsert", record("appointments", "TEST-1").put("status", "Tamamlandı")));
        send(200, change("appointments", "TEST-1", "upsert", record("appointments", "TEST-1").put("status", "Tamamlandı")));
        assertEquals(1, payments.findAll().stream().filter(p -> p.getAppointmentId().equals("TEST-1")).count());
        send(200, change("appointments", "TEST-1", "upsert", record("appointments", "TEST-1").put("status", "İptal Edildi")));
        assertEquals("İptal Edildi", payments.findAll().stream().filter(p -> p.getAppointmentId().equals("TEST-1")).findFirst().orElseThrow().getStatus());
        send(200, change("appointments", "TEST-1", "upsert", record("appointments", "TEST-1").put("status", "Onaylandı")));
        assertEquals("Bekliyor", payments.findAll().stream().filter(p -> p.getAppointmentId().equals("TEST-1")).findFirst().orElseThrow().getStatus());
    }
    @Test void cancellationReopeningChecksOccupiedTime() throws Exception {
        send(200, change("appointments", "TEST-1", "upsert", booking("TEST-1", "09:00").put("status", "İptal Edildi")));
        send(200, change("appointments", "TEST-2", "upsert", booking("TEST-2", "09:00")));
        send(400, change("appointments", "TEST-1", "upsert", record("appointments", "TEST-1").put("status", "Onaylandı")));
    }
    @Test void paidAppointmentsAndRelatedRecordsCannotBeDeleted() throws Exception {
        JsonNode payment = state.withArray("payments").get(0); String id = payment.path("appointmentId").asText();
        send(400, change("appointments", id, "delete", null));
        send(400, change("payments", payment.path("id").asText(), "delete", null));
        send(400, change("customers", "M001", "delete", null));
        send(400, change("employees", "U001", "delete", null));
        send(400, change("services", "H001", "delete", null));
    }
    @Test void customersCrudAndProfilesRemainSynchronized() throws Exception {
        ObjectNode customer = record("customers", "M001").put("id", "TEST-C").put("name", "Deneme Müşteri").put("email", "test@example.com");
        send(200, change("customers", "TEST-C", "upsert", customer)); assertTrue(customers.existsById("TEST-C"));
        send(200, change("customers", "TEST-C", "upsert", customer.put("name", "Yeni Ad")));
        assertEquals("Yeni Ad", customers.findById("TEST-C").orElseThrow().getName());
        send(200, change("customers", "TEST-C", "delete", null)); assertFalse(customers.existsById("TEST-C"));
        send(200, change("customers", "M001", "upsert", record("customers", "M001").put("name", "Elif Yeni")));
        assertEquals("Yeni", state.path("profiles").path(accounts.findByRoleAndPersonId("customer", "M001").orElseThrow().getId()).path("lastName").asText());
    }
    @Test void invalidStockRatingAndDuplicateEmailAreRejected() throws Exception {
        send(400, change("products", "P001", "upsert", record("products", "P001").put("stock", -1)));
        send(400, change("customers", "M002", "upsert", record("customers", "M002").put("email", "elif@example.com")));
        send(400, change("reviews", "D001", "upsert", record("reviews", "D001").put("stars", 6)));
    }
    @Test void malformedFieldsAreRejectedWithoutPartialPersistence() throws Exception {
        send(400, change("products", "P001", "upsert", record("products", "P001").put("stock", "text")));
        String admin = accounts.findByEmailIgnoreCase("defne@example.com").orElseThrow().getId();
        send(400, change("profiles", admin, "upsert", ((ObjectNode) state.path("profiles").path(admin)).deepCopy().put("lastName", " ")));
    }
    @Test void staleBrowserCannotOverwriteNewerChanges() throws Exception {
        long oldRevision = state.path("revision").asLong();
        send(200, change("products", "P001", "upsert", record("products", "P001").put("stock", 20)));
        state.put("revision", oldRevision);
        send(409, change("products", "P001", "upsert", record("products", "P001").put("stock", 99)));
        assertEquals(20, salon.state().path("products").get(0).path("stock").asInt());
    }
    @Test void favoritesSettingsAndNotesArePersisted() throws Exception {
        ObjectNode config = state.withObject("settings").deepCopy().put("name", "Deneme Salonu");
        send(200, change("settings", "salon", "upsert", config));
        assertEquals("Deneme Salonu", salon.state().path("settings").path("name").asText());
        send(200, change("appointments", "TEST-1", "upsert", booking("TEST-1", "09:00")));
        send(200, change("appointments", "TEST-1", "upsert", record("appointments", "TEST-1").put("processNote", "Bakım notu").put("products", "Cilt bakım serumu").put("status", "İşlem Tamamlandı")));
        assertEquals("Bakım notu", appointments.findById("TEST-1").orElseThrow().getProcessNote());
    }
    @ParameterizedTest @ValueSource(strings = {"employees", "services", "products", "campaigns"})
    void managementCrudUsesTypedRepositories(String collection) throws Exception {
        String prototype = Map.of("employees", "U001", "services", "H001", "products", "P001", "campaigns", "K001").get(collection);
        ObjectNode value = record(collection, prototype).put("id", "TEST-CRUD").put("name", "Yeni kayıt");
        if (collection.equals("employees")) value.put("email", "new@example.com");
        if (collection.equals("campaigns")) value.put("code", "TESTCODE");
        send(200, change(collection, "TEST-CRUD", "upsert", value));
        value = record(collection, "TEST-CRUD").put("name", "Düzenlenen kayıt");
        send(200, change(collection, "TEST-CRUD", "upsert", value));
        assertEquals("Düzenlenen kayıt", EntityCatalog.find(salon.state(), collection, "TEST-CRUD").path("name").asText());
        send(200, change(collection, "TEST-CRUD", "delete", null));
        assertNull(EntityCatalog.find(salon.state(), collection, "TEST-CRUD"));
    }
    @Test void registrationValidatesOnServerWithoutPersistingPasswords() throws Exception {
        ObjectNode form = mapper.createObjectNode().put("firstName", "Ada").put("lastName", "Yılmaz").put("email", "ada@example.com").put("phone", "0532 123 45 67")
                .put("password", "Example123!").put("repeatPassword", "wrong").put("consent", true);
        mvc.perform(post("/api/auth/register").with(csrf()).contentType(MediaType.APPLICATION_JSON).content(mapper.writeValueAsBytes(form))).andExpect(status().isBadRequest());
        form.put("repeatPassword", "Example123!");
        mvc.perform(post("/api/auth/register").with(csrf()).contentType(MediaType.APPLICATION_JSON).content(mapper.writeValueAsBytes(form))).andExpect(status().isCreated());
        assertFalse(salon.state().toString().contains("Example123!")); assertEquals(5, customers.count());
    }
}
