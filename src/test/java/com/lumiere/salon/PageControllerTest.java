package com.lumiere.salon;

import java.util.Map;
import java.util.stream.Stream;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.*;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.head;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class PageControllerTest {
    @Autowired
    private MockMvc mvc;
    @Autowired private AccountDetailsService users;
    private RequestPostProcessor as(String role) {
        return user(users.loadUserByUsername(Map.of("customer", "elif@example.com", "employee", "ece@example.com", "admin", "defne@example.com").get(role)));
    }

    static Stream<Arguments> panelPages() {
        return Map.of(
                "customer", "dashboard booking appointments appointment-detail services favorites history reviews profile",
                "employee", "dashboard calendar appointments today appointment-detail customers services history profile",
                "admin", "dashboard appointments appointment-detail customers employees services products campaigns payments reports settings profile")
                .entrySet().stream().flatMap(entry -> Stream.of(entry.getValue().split(" "))
                        .map(page -> Arguments.of(entry.getKey(), page)));
    }

    @ParameterizedTest
    @MethodSource("panelPages")
    void allPanelPagesAndLegacyLinksUseControllers(String role, String page) throws Exception {
        Class<?> controller = switch (role) {
            case "customer" -> CustomerController.class;
            case "employee" -> EmployeeController.class;
            default -> AdminController.class;
        };
        mvc.perform(get("/" + role + "/" + page).queryParam("id", "RND-2026-00123").with(as(role)))
                .andExpect(status().isOk()).andExpect(handler().handlerType(controller))
                .andExpect(content().contentTypeCompatibleWith(MediaType.TEXT_HTML))
                .andExpect(content().string(containsString("data-role=\"" + role + "\"")))
                .andExpect(content().string(containsString("data-page=\"" + page + "\"")))
                .andExpect(content().string(containsString("data-root=\"/\" data-routing=\"controller\"")))
                .andExpect(content().string(containsString("src=\"/js/app.js\"")))
                .andExpect(view().name(role + "-" + page))
                .andExpect(model().attributeExists("salonState"))
                .andExpect(content().string(containsString("window.SalonBootstrap =")))
                .andExpect(content().string(not(containsString("../../"))))
                .andReturn();
        mvc.perform(get("/pages/" + role + "/" + page + ".html").with(as(role)))
                .andExpect(status().isOk()).andExpect(handler().handlerType(controller))
                .andExpect(view().name(role + "-" + page));
    }

    @Test
    void publicPagesUseControllersAndKeepLegacyLinks() throws Exception {
        for (String path : new String[] {"/", "/index.html", "/login", "/login.html", "/register", "/register.html", "/reset-password"}) {
            mvc.perform(get(path)).andExpect(status().isOk())
                    .andExpect(handler().handlerType(PublicController.class))
                    .andExpect(content().string(containsString("data-routing=\"controller\"")))
                    .andExpect(content().string(containsString("src=\"/js/app.js\"")));
        }
    }

    @Test
    void assetsRemainAvailableWithoutExposingArbitraryHtml() throws Exception {
        for (String path : new String[] {"/css/base.css", "/js/app.js", "/images/facial.jpg",
                "/vendor/bootstrap/bootstrap.min.css", "/vendor/chart/chart.umd.js"}) {
            mvc.perform(get(path)).andExpect(status().isOk());
        }
        for (String path : new String[] {"/admin/booking", "/customer/reports", "/employee/payments",
                "/admin/missing", "/pages/admin/missing.html", "/src/main/resources/static/index.html", "/pom.xml"}) {
            String role = path.startsWith("/customer/") ? "customer" : path.startsWith("/employee/") ? "employee" : "admin";
            mvc.perform(get(path).with(as(role))).andExpect(status().isNotFound());
        }
        mvc.perform(post("/customer/booking").with(as("customer")).with(csrf())).andExpect(status().isMethodNotAllowed());
        mvc.perform(head("/admin/dashboard").with(as("admin"))).andExpect(status().isOk());
    }

    @Test
    void deploymentUnderContextPathKeepsAssetsAndNavigationAtApplicationRoot() throws Exception {
        mvc.perform(get("/salon/customer/appointment-detail?id=RND-2026-00123").contextPath("/salon").with(as("customer")))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("data-root=\"/salon/\" data-routing=\"controller\"")))
                .andExpect(content().string(containsString("href=\"/salon/css/base.css\"")))
                .andExpect(content().string(containsString("src=\"/salon/js/app.js\"")));
    }

    @Test
    void loginAuthenticatesTheStoredAccountAndIgnoresForgedRole() throws Exception {
        mvc.perform(post("/login").with(csrf()).param("role", "admin").param("email", "ece@example.com").param("password", "Salon2026!"))
                .andExpect(status().is3xxRedirection()).andExpect(redirectedUrl("/employee/dashboard"));
        mvc.perform(post("/login").with(csrf()).param("email", "ece@example.com").param("password", "wrong"))
                .andExpect(status().is3xxRedirection()).andExpect(redirectedUrl("/login?error"));
    }
}
