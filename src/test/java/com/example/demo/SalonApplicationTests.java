package com.example.demo;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.DayOfWeek;
import java.time.temporal.TemporalAdjusters;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class SalonApplicationTests {
    @Autowired MockMvc mvc;
    @Autowired AccountDetailsService users;
    @Autowired SalonService salon;
    @Autowired ObjectMapper mapper;

    private long revision() {
        return salon.state().path("revision").asLong();
    }

    @Test
    void appointmentFormsAndRestUseTheSameRecords() throws Exception {
        String list = "/admin/randevular";
        String api = "/api/admin/appointments";
        var admin = user(users.loadUserByUsername("defne@example.com"));
        var customer = user(users.loadUserByUsername("elif@example.com"));
        mvc.perform(get(list).with(customer)).andExpect(status().isForbidden());
        mvc.perform(get(api).with(customer)).andExpect(status().isForbidden());
        mvc.perform(get(list).with(admin)).andExpect(status().isOk());
        mvc.perform(get(list + "/addnew").with(admin)).andExpect(status().isOk());
        String date = SalonService.today().plusMonths(6).with(TemporalAdjusters.next(DayOfWeek.MONDAY)).toString();
        var form = new AppointmentForm(revision(), "M001", "U001", "H001", date, "10:00", "Onay Bekliyor", "");
        String json = mapper.writeValueAsString(form);
        var response = mvc.perform(post(api).with(admin).with(csrf()).contentType(MediaType.APPLICATION_JSON).content(json))
                .andExpect(status().isCreated()).andReturn().getResponse();
        String id = mapper.readTree(response.getContentAsByteArray()).get("id").asText();
        mvc.perform(get(api + "/find/customer/M001").with(admin)).andExpect(status().isOk());
        mvc.perform(get(api + "/find/date-after/" + SalonService.today()).with(admin)).andExpect(status().isOk());
        mvc.perform(get(list + "/edit/" + id).with(admin)).andExpect(status().isOk());
        mvc.perform(post(list + "/update/" + id).with(admin).with(csrf())
                .param("revision", String.valueOf(revision())).param("customerId", "M001")
                .param("employeeId", "U001").param("serviceId", "H001").param("date", date)
                .param("time", "11:00").param("status", "Onaylandı").param("note", "Bakım"))
                .andExpect(redirectedUrl(list));
        mvc.perform(get(api + "/" + id).with(admin)).andExpect(jsonPath("$.time").value("11:00"));
        mvc.perform(put(api + "/" + id).with(admin).with(csrf()).contentType(MediaType.APPLICATION_JSON).content(json))
                .andExpect(status().isConflict());
        mvc.perform(post(list + "/delete/" + id).with(admin).with(csrf()).param("revision", String.valueOf(revision())))
                .andExpect(redirectedUrl(list));
        mvc.perform(get(api + "/" + id).with(admin)).andExpect(status().isNotFound());
        mvc.perform(post(list + "/save").with(admin).with(csrf())
                .param("revision", String.valueOf(revision())).param("customerId", "M001")
                .param("employeeId", "U001").param("serviceId", "H001").param("date", date)
                .param("time", "10:00").param("status", "Onay Bekliyor"))
                .andExpect(redirectedUrl(list));
        String rows = mvc.perform(get(api + "/find/date-after/" + java.time.LocalDate.parse(date).minusDays(1))
                .with(admin)).andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        String created = mapper.readTree(rows).get(0).get("id").asText();
        mvc.perform(delete(api + "/" + created).with(admin).with(csrf()).param("revision", String.valueOf(revision())))
                .andExpect(status().isNoContent());
    }
}
