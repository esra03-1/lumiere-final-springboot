package com.lumiere.salon;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.*;
import org.springframework.context.event.EventListener;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
@Order(20)
public class AccountInitializer implements ApplicationRunner {
    public record ResetCompleted() {}
    private final UserAccountRepository accounts;
    private final ProfileRepository profiles;
    private final CustomerRepository customers;
    private final EmployeeRepository employees;
    private final SalonSettingsRepository settings;
    private final AccountService service;
    private final String initialPassword;
    public AccountInitializer(UserAccountRepository accounts, ProfileRepository profiles, CustomerRepository customers,
            EmployeeRepository employees, SalonSettingsRepository settings, AccountService service,
            @Value("${salon.initial-password}") String initialPassword) {
        this.accounts = accounts; this.profiles = profiles; this.customers = customers; this.employees = employees;
        this.settings = settings; this.service = service; this.initialPassword = initialPassword;
    }
    @Override @Transactional public void run(ApplicationArguments args) { initialize(); }
    @EventListener @Transactional public void afterReset(ResetCompleted event) { initialize(); }
    private void initialize() {
        settings.lockSettings();
        if (accounts.count() != 0) return;
        for (var customer : customers.findAll()) if (customer.getId().matches("M00[1-4]"))
            service.create("customer", customer.getId(), customer.getEmail(), initialPassword, service.fromName(customer.getName(), customer.getEmail(), customer.getPhone()));
        for (var employee : employees.findAll()) if (employee.getId().matches("U00[1-4]"))
            service.create("employee", employee.getId(), employee.getEmail(), initialPassword, service.fromName(employee.getName(), employee.getEmail(), employee.getPhone()));
        Profile admin = profiles.findById("admin").orElseGet(() -> service.profile("Defne", "Arslan", "defne@example.com", "0532 555 66 77"));
        Profile copy = service.profile(admin.getFirstName(), admin.getLastName(), admin.getEmail(), admin.getPhone());
        service.create("admin", "ADMIN", admin.getEmail(), initialPassword, copy);
        for (String id : java.util.List.of("customer", "employee", "admin")) profiles.deleteById(id);
    }
}
