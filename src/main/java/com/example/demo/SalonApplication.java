package com.example.demo;

import org.springframework.context.annotation.Bean;
import org.springframework.boot.web.client.RestTemplateBuilder;
import org.springframework.web.client.RestTemplate;
import java.time.Duration;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class SalonApplication {
    @Bean
    public RestTemplate getRestTemplate(RestTemplateBuilder builder) {
        return builder.connectTimeout(Duration.ofSeconds(3)).readTimeout(Duration.ofSeconds(15)).build();
    }

    public static void main(String[] args) {
        SpringApplication.run(SalonApplication.class, args);
    }
}
