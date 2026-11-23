package com.lumiere.salon;

import com.fasterxml.jackson.databind.*;
import com.fasterxml.jackson.databind.node.*;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.nio.file.*;
import java.time.*;
import java.util.*;
import javax.imageio.ImageIO;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.*;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.*;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class SecurityWorkflowTest {
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper mapper;
    @Autowired SalonService salon;
    @Autowired SeedService seed;
    @Autowired UserAccountRepository accounts;
    @Autowired CustomerRepository customers;
    @Autowired ProfileRepository profiles;
    @Autowired PasswordResetRepository resets;
    @Autowired AccountDetailsService users;
    @Autowired PasswordEncoder encoder;
    private final String customer = "elif@example.com", other = "zeynep@example.com", admin = "defne@example.com", employee = "ece@example.com";
    @BeforeEach void reset() throws Exception { seed.reset(salon.state().path("revision").asLong()); }
    private RequestPostProcessor as(String email) { return user(users.loadUserByUsername(email)); }
    private ObjectNode data(String email) throws Exception {
        return (ObjectNode) mapper.readTree(mvc.perform(get("/api/state").with(as(email))).andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
    }
    private ResultActions json(String url, Object value, String email) throws Exception {
        var request = post(url).with(csrf()).contentType(MediaType.APPLICATION_JSON).content(mapper.writeValueAsBytes(value));
        if (email != null) request.with(as(email)); return mvc.perform(request);
    }
    private ObjectNode change(String collection, String id, JsonNode value) {
        ObjectNode c = mapper.createObjectNode().put("collection", collection).put("id", id).put("operation", "upsert");
        if (value != null) c.set("value", value); return c;
    }
    private ResultActions save(String email, ObjectNode... changes) throws Exception {
        ObjectNode body = mapper.createObjectNode().put("revision", salon.state().path("revision").asLong());
        for (ObjectNode c : changes) body.withArray("changes").add(c); return json("/api/changes", body, email);
    }
    private String day() {
        LocalDate date = SalonService.today().plusDays(14); while (date.getDayOfWeek() == DayOfWeek.SUNDAY) date = date.plusDays(1); return date.toString();
    }
    private ObjectNode booking(String id, String owner) {
        return mapper.createObjectNode().put("id", id).put("customerId", owner).put("employeeId", "U001").put("serviceId", "H001")
                .put("date", day()).put("time", "09:00").put("duration", 1).put("price", 1).put("status", "Onay Bekliyor");
    }
    @Test void anonymousAndWrongRoleCannotReadPanelsOrChangeData() throws Exception {
        mvc.perform(get("/api/state")).andExpect(status().isUnauthorized());
        mvc.perform(get("/customer/dashboard")).andExpect(redirectedUrl("/login"));
        mvc.perform(get("/admin/dashboard").with(as(customer))).andExpect(status().isForbidden());
        mvc.perform(post("/api/changes").with(as(admin)).contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isForbidden());
        mvc.perform(post("/api/demo/reset").with(as(admin)).with(csrf())).andExpect(status().isForbidden());
        String home = mvc.perform(get("/")).andReturn().getResponse().getContentAsString();
        assertFalse(home.contains("elif@example.com")); assertFalse(home.contains("defne@example.com"));
    }
    @Test void persistedPasswordsAreHashedAndRoleCannotBeChosenAtLogin() throws Exception {
        var account = accounts.findByEmailIgnoreCase(customer).orElseThrow();
        assertNotEquals("Salon2026!", account.getPasswordHash()); assertTrue(encoder.matches("Salon2026!", account.getPasswordHash()));
        mvc.perform(post("/login").with(csrf()).param("email", customer).param("password", "Salon2026!").param("role", "admin"))
                .andExpect(redirectedUrl("/customer/dashboard"));
        mvc.perform(post("/login").with(csrf()).param("email", customer).param("password", "wrong"))
                .andExpect(redirectedUrl("/login?error"));
        assertFalse(data(admin).toString().contains("passwordHash"));
    }
    @Test void registrationCreatesIndependentAccountAndValidatesFields() throws Exception {
        Map<String, Object> form = new HashMap<>(Map.of("firstName", "Yeni", "lastName", "Üye", "email", "new@example.com", "phone", "0532 123 45 67", "password", "Yeni1234!", "repeatPassword", "Yeni1234!", "consent", true));
        json("/api/auth/register", form, null).andExpect(status().isCreated());
        var account = accounts.findByEmailIgnoreCase("new@example.com").orElseThrow();
        assertEquals("customer", account.getRole()); assertTrue(customers.existsById(account.getPersonId())); assertTrue(profiles.existsById(account.getId()));
        assertTrue(encoder.matches("Yeni1234!", account.getPasswordHash()));
        assertEquals(0, data("new@example.com").path("appointments").size());
        assertEquals(0, data("new@example.com").path("favorites").size());
        json("/api/auth/register", form, null).andExpect(status().isBadRequest());
        form.put("email", "new2@example.com"); form.put("repeatPassword", "otherpassword");
        json("/api/auth/register", form, null).andExpect(status().isBadRequest());
        form.put("repeatPassword", "Yeni1234!"); form.put("consent", false);
        json("/api/auth/register", form, null).andExpect(status().isBadRequest());
    }
    @Test void stateContainsOnlyOwnAppointmentsProfilePaymentsAndFavorites() throws Exception {
        ObjectNode first = data(customer), second = data(other), worker = data(employee);
        String firstId = first.path("currentUser").path("personId").asText();
        for (JsonNode row : first.withArray("appointments")) assertEquals(firstId, row.path("customerId").asText());
        assertEquals(1, first.path("customers").size()); assertEquals(1, first.path("profiles").size());
        assertEquals(0, first.path("products").size()); assertFalse(first.has("customerFavorites"));
        for (JsonNode row : worker.withArray("appointments")) assertEquals("U001", row.path("employeeId").asText());
        String before = second.path("favorites").toString();
        save(customer, change("favorites", "H002", null)).andExpect(status().isOk());
        assertTrue(data(customer).path("favorites").toString().contains("H002"));
        assertEquals(before, data(other).path("favorites").toString());
        assertTrue(data(admin).path("customers").size() >= 4);
    }
    @Test void customerCannotForgeOwnerAlterPriceCompleteAppointmentOrWriteAdminData() throws Exception {
        save(customer, change("appointments", "FORGED", booking("FORGED", "M002"))).andExpect(status().isForbidden());
        save(customer, change("appointments", "OWN", booking("OWN", "M001"))).andExpect(status().isOk());
        ObjectNode own = EntityCatalog.find(salon.state(), "appointments", "OWN").deepCopy();
        assertEquals(1500, own.path("price").asInt()); assertEquals(60, own.path("duration").asInt());
        save(customer, change("appointments", "OWN", own.deepCopy().put("status", "Tamamlandı"))).andExpect(status().isForbidden());
        save(customer, change("appointments", "OWN", own.deepCopy().put("employeeId", "U002"))).andExpect(status().isForbidden());
        save(customer, change("products", "UR001", mapper.createObjectNode())).andExpect(status().isForbidden());
        save(customer, change("appointments", "OWN", own.put("status", "İptal Edildi"))).andExpect(status().isOk());
    }
    @Test void availabilityHidesOtherCustomersWhileBlockingOccupiedSlots() throws Exception {
        save(customer, change("appointments", "BUSY", booking("BUSY", "M001"))).andExpect(status().isOk());
        String body = mvc.perform(get("/api/availability").with(as(other)).param("employeeId", "U001").param("serviceId", "H001").param("date", day()))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        JsonNode slots = mapper.readTree(body);
        assertFalse(body.contains("M001")); assertFalse(body.contains("BUSY"));
        assertFalse(java.util.stream.StreamSupport.stream(slots.spliterator(), false).filter(s -> s.path("time").asText().equals("09:00")).findFirst().orElseThrow().path("available").asBoolean());
        mvc.perform(get("/api/availability").with(as(other)).param("employeeId", "U001").param("serviceId", "H001").param("date", day()).param("excludeId", "BUSY"))
                .andExpect(status().isForbidden());
    }
    @Test void employeeCanUpdateOwnProcessButCannotTakeOverOtherAppointmentOrPayments() throws Exception {
        save(customer, change("appointments", "PROCESS", booking("PROCESS", "M001"))).andExpect(status().isOk());
        ObjectNode own = EntityCatalog.find(salon.state(), "appointments", "PROCESS").deepCopy();
        save(employee, change("appointments", "PROCESS", own.deepCopy().put("status", "İşlem Başladı").put("processNote", "Test bakım notu"))).andExpect(status().isOk());
        own = EntityCatalog.find(salon.state(), "appointments", "PROCESS").deepCopy();
        save(employee, change("appointments", "PROCESS", own.deepCopy().put("price", 1))).andExpect(status().isForbidden());
        save(employee, change("appointments", "PROCESS", own.deepCopy().put("status", "Tamamlandı"))).andExpect(status().isForbidden());
        save("derya@example.com", change("appointments", "PROCESS", own)).andExpect(status().isForbidden());
        json("/api/admin/accounts", Map.of("role", "customer", "personId", "M001", "password", "Other123!"), employee).andExpect(status().isForbidden());
    }
    @Test void profileUpdatesOnlyOwnRecordAndSynchronizesLoginEmail() throws Exception {
        ObjectNode state = data(customer), profile = state.path("profiles").path("customer").deepCopy();
        String id = state.path("currentUser").path("id").asText();
        String otherId = accounts.findByEmailIgnoreCase(other).orElseThrow().getId();
        save(customer, change("profiles", otherId, profile)).andExpect(status().isForbidden());
        save(customer, change("profiles", id, profile.deepCopy().put("id", otherId))).andExpect(status().isForbidden());
        save(customer, change("profiles", id, profile.put("email", "changed@example.com").put("firstName", "Yeni Elif"))).andExpect(status().isOk());
        assertTrue(accounts.findByEmailIgnoreCase("changed@example.com").isPresent());
        assertEquals("changed@example.com", customers.findById("M001").orElseThrow().getEmail());
        mvc.perform(post("/login").with(csrf()).param("email", "changed@example.com").param("password", "Salon2026!")).andExpect(redirectedUrl("/customer/dashboard"));
    }
    @Test void passwordChangeRequiresOldPasswordAndRevokesExistingSessions() throws Exception {
        var stale = users.loadUserByUsername(customer);
        json("/api/account/password", Map.of("oldPassword", "wrong", "password", "Changed123!", "repeatPassword", "Changed123!"), customer).andExpect(status().isBadRequest());
        json("/api/account/password", Map.of("oldPassword", "Salon2026!", "password", "Changed123!", "repeatPassword", "Changed123!"), customer).andExpect(status().isOk());
        mvc.perform(get("/api/state").with(user(stale))).andExpect(status().isUnauthorized());
        mvc.perform(post("/login").with(csrf()).param("email", customer).param("password", "Salon2026!")).andExpect(redirectedUrl("/login?error"));
        mvc.perform(post("/login").with(csrf()).param("email", customer).param("password", "Changed123!")).andExpect(redirectedUrl("/customer/dashboard"));
    }
    @Test void recoveryUsesHashedExpiringSingleUseTokenAndGenericResponses() throws Exception {
        String a = json("/api/auth/recovery", Map.of("email", customer), null).andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        String b = json("/api/auth/recovery", Map.of("email", "missing@example.com"), null).andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        assertEquals(a, b); assertEquals(1, resets.count());
        String token;
        try (var paths = Files.list(Path.of(".tools/test-mail-outbox"))) {
            Path newest = paths.max(Comparator.comparing(path -> path.getFileName().toString())).orElseThrow();
            token = Files.readString(newest).split("token=")[1].split("\\s")[0];
        }
        assertNotEquals(token, resets.findAll().get(0).getId());
        Map<String, String> form = Map.of("token", token, "password", "Reset123!", "repeatPassword", "Reset123!");
        json("/api/auth/reset-password", form, null).andExpect(status().isOk());
        json("/api/auth/reset-password", form, null).andExpect(status().isBadRequest());
        assertTrue(encoder.matches("Reset123!", accounts.findByEmailIgnoreCase(customer).orElseThrow().getPasswordHash()));
    }
    @Test void uploadsAreValidatedPersistedAndPrivateExceptPublicStaffPhoto() throws Exception {
        var bytes = new ByteArrayOutputStream(); ImageIO.write(new BufferedImage(8, 8, BufferedImage.TYPE_INT_RGB), "png", bytes);
        String id = accounts.findByEmailIgnoreCase(customer).orElseThrow().getId();
        mvc.perform(multipart("/api/account/photo").file(new MockMultipartFile("photo", "image.png", "image/png", bytes.toByteArray())).with(as(customer)).with(csrf())).andExpect(status().isOk());
        assertNotNull(profiles.findById(id).orElseThrow().getPhoto());
        mvc.perform(get("/media/profile/" + id).with(as(customer))).andExpect(status().isOk()).andExpect(content().contentType(MediaType.IMAGE_PNG));
        mvc.perform(get("/media/profile/" + id).with(as(other))).andExpect(status().isNotFound());
        mvc.perform(get("/media/profile/" + id)).andExpect(status().isNotFound());
        mvc.perform(multipart("/api/account/photo").file(new MockMultipartFile("photo", "bad.png", "image/png", "not image".getBytes())).with(as(customer)).with(csrf())).andExpect(status().isBadRequest());
        String staffId = accounts.findByEmailIgnoreCase(employee).orElseThrow().getId();
        mvc.perform(multipart("/api/account/photo").file(new MockMultipartFile("photo", "image.png", "image/png", bytes.toByteArray())).with(as(employee)).with(csrf())).andExpect(status().isOk());
        mvc.perform(get("/media/profile/" + staffId)).andExpect(status().isOk());
    }
    @Test void passiveAccountsAndAdminPasswordResetRevokePreviouslyAuthenticatedPrincipals() throws Exception {
        var stale = users.loadUserByUsername(customer);
        json("/api/admin/accounts", Map.of("role", "customer", "personId", "M001", "password", "Admin123!"), admin).andExpect(status().isOk());
        mvc.perform(get("/api/state").with(user(stale))).andExpect(status().isUnauthorized());
        var person = EntityCatalog.find(salon.state(), "customers", "M001").deepCopy(); person.put("status", "Pasif");
        save(admin, change("customers", "M001", person)).andExpect(status().isOk());
        mvc.perform(post("/login").with(csrf()).param("email", customer).param("password", "Admin123!")).andExpect(redirectedUrl("/login?error"));
    }
    @Test void logoutInvalidatesHttpSessionAndRequiresCsrf() throws Exception {
        MockHttpSession session = (MockHttpSession) mvc.perform(post("/login").with(csrf()).param("email", customer).param("password", "Salon2026!"))
                .andExpect(status().is3xxRedirection()).andReturn().getRequest().getSession(false);
        mvc.perform(post("/logout").session(session)).andExpect(status().isForbidden());
        mvc.perform(post("/logout").session(session).with(csrf())).andExpect(redirectedUrl("/login?logout")); assertTrue(session.isInvalid());
    }
    @Test void expiredResetLinkCannotChangePassword() throws Exception {
        json("/api/auth/recovery", Map.of("email", customer), null).andExpect(status().isOk());
        String token;
        try (var paths = Files.list(Path.of(".tools/test-mail-outbox"))) {
            Path newest = paths.max(Comparator.comparing(path -> path.getFileName().toString())).orElseThrow();
            token = Files.readString(newest).split("token=")[1].split("\\s")[0];
        }
        var reset = resets.findAll().get(0); reset.setExpiresAt(Instant.now().minusSeconds(1)); resets.saveAndFlush(reset);
        json("/api/auth/reset-password", Map.of("token", token, "password", "Expired123!", "repeatPassword", "Expired123!"), null).andExpect(status().isBadRequest());
        assertTrue(encoder.matches("Salon2026!", accounts.findByEmailIgnoreCase(customer).orElseThrow().getPasswordHash()));
    }
    @Test void reminderProducesDeliveryAndRespectsCustomerPreference() throws Exception {
        long before; Path outbox=Path.of(".tools/test-mail-outbox"); Files.createDirectories(outbox);
        try (var files=Files.list(outbox)) { before=files.count(); }
        save(customer, change("appointments", "REMIND", booking("REMIND", "M001"))).andExpect(status().isOk());
        ObjectNode appointment=EntityCatalog.find(salon.state(), "appointments", "REMIND").deepCopy().put("reminder", true);
        save(admin, change("appointments", "REMIND", appointment)).andExpect(status().isOk());
        try (var files=Files.list(outbox)) { assertEquals(before+1,files.count()); }
        save(admin, change("appointments", "REMIND", appointment)).andExpect(status().isOk());
        try (var files=Files.list(outbox)) { assertEquals(before+1,files.count()); }
        ObjectNode own=data(customer), profile=own.path("profiles").path("customer").deepCopy();
        save(customer, change("profiles", own.path("currentUser").path("id").asText(), profile.put("emailNotice", false))).andExpect(status().isOk());
        save(admin, change("appointments", "REMIND", appointment.put("reminder", false))).andExpect(status().isOk());
        save(admin, change("appointments", "REMIND", appointment.put("reminder", true))).andExpect(status().isBadRequest());
        assertFalse(EntityCatalog.find(salon.state(), "appointments", "REMIND").path("reminder").asBoolean());
    }
}
