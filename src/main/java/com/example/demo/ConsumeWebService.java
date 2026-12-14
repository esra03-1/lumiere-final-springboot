package com.example.demo;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.net.URI;
import java.util.List;
import org.springframework.http.*;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.*;

@RestController
@RequestMapping("/api/admin/template/appointments")
public class ConsumeWebService {
    private final RestTemplate restTemplate;

    public ConsumeWebService(RestTemplate restTemplate) {
        this.restTemplate = restTemplate;
    }

    @GetMapping
    public ResponseEntity<String> getAppointments(HttpServletRequest request) {
        return exchange(request, HttpMethod.GET, null, null);
    }

    @PostMapping
    public ResponseEntity<String> createAppointment(HttpServletRequest request, CsrfToken csrf,
                                                     @Valid @RequestBody AppointmentForm form) {
        return exchange(request, HttpMethod.POST, form, csrf);
    }

    private ResponseEntity<String> exchange(HttpServletRequest request, HttpMethod method,
                                            AppointmentForm form, CsrfToken csrf) {
        // Oturum yalnızca bu sunucunun sabit yerel adresine iletilir.
        URI target = URI.create("http://127.0.0.1:" + request.getLocalPort()
                + request.getContextPath() + "/api/admin/appointments");
        HttpHeaders headers = new HttpHeaders();
        headers.setAccept(List.of(MediaType.APPLICATION_JSON));
        headers.set(HttpHeaders.COOKIE, "JSESSIONID=" + request.getSession().getId());
        if (csrf != null) headers.set(csrf.getHeaderName(), csrf.getToken());
        try {
            var response = restTemplate.exchange(target, method, new HttpEntity<>(form, headers), String.class);
            return ResponseEntity.status(response.getStatusCode()).contentType(MediaType.APPLICATION_JSON)
                    .body(response.getBody());
        } catch (RestClientResponseException error) {
            return ResponseEntity.status(error.getStatusCode()).contentType(MediaType.APPLICATION_JSON)
                    .body(error.getResponseBodyAsString());
        } catch (RestClientException error) {
            return ResponseEntity.status(HttpStatus.BAD_GATEWAY).build();
        }
    }
}
