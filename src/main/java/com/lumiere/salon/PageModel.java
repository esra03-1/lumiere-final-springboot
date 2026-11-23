package com.lumiere.salon;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.Map;
import org.springframework.stereotype.Component;
import org.springframework.ui.Model;

@Component
public class PageModel {
    private final SalonService salon;
    private final ObjectMapper mapper;
    public PageModel(SalonService salon, ObjectMapper mapper) { this.salon = salon; this.mapper = mapper; }
    public String view(String name, Model model) {
        model.addAttribute("salonState", mapper.convertValue(salon.visibleState(), Map.class));
        model.addAttribute("scripts", java.util.List.of("data", "ui", "shared", "customer", "employee", "admin", "reports", "public", "app"));
        return name;
    }
}
