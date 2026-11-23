package com.lumiere.salon;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.client.RestTemplate;

/** Same HTTP client technology as the course sample, available for integrations. */
@Configuration
public class ClientConfig {
    @Bean
    public RestTemplate restTemplate() { return new RestTemplate(); }
}
