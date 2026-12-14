package com.example.demo;

import jakarta.validation.Valid;
import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.stereotype.Controller;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.ui.Model;
import org.springframework.validation.BindingResult;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;

@Controller
@RequestMapping("/admin/randevular")
public class AppointmentController {
    private final AppointmentService service;
    private final SalonService salon;
    private static final String LIST = "redirect:/admin/randevular";

    public AppointmentController(AppointmentService service, SalonService salon) {
        this.service = service;
        this.salon = salon;
    }

    private long options(Model model) {
        var state = salon.visibleState();
        for (String key : new String[]{"customers", "employees", "services"}) {
            Map<String, String> names = new LinkedHashMap<>();
            state.path(key).forEach(row -> names.put(row.path("id").asText(), row.path("name").asText()));
            model.addAttribute(key, names);
        }
        model.addAttribute("statuses", SalonService.STATUSES);
        long revision = state.path("revision").asLong();
        model.addAttribute("revision", revision);
        return revision;
    }

    @GetMapping
    @Transactional
    public String showAppointmentList(Model model) {
        options(model);
        model.addAttribute("appointments", service.getAllAppointments());
        return "randevular";
    }

    @GetMapping("/addnew")
    public String addNewAppointment(Model model) {
        model.addAttribute("appointment", new AppointmentForm(options(model), "", "", "",
                SalonService.today().toString(), "10:00", SalonService.STATUSES.getFirst(), ""));
        return "randevu-ekle";
    }

    @GetMapping("/edit/{id}")
    @Transactional
    public String showUpdateForm(@PathVariable String id, Model model) {
        long revision = options(model);
        model.addAttribute("appointment", AppointmentForm.from(service.getAppointmentById(id), revision));
        model.addAttribute("id", id);
        return "randevu-guncelle";
    }

    @PostMapping({"/save", "/update/{id}"})
    public String saveAppointment(@PathVariable(required = false) String id,
            @Valid @ModelAttribute("appointment") AppointmentForm form, BindingResult result, Model model) {
        if (!result.hasErrors()) {
            try {
                service.saveAppointment(id, form);
                return LIST;
            } catch (DomainException error) {
                result.reject("appointment", error.getMessage());
            }
        }
        options(model);
        model.addAttribute("id", id);
        return id == null ? "randevu-ekle" : "randevu-guncelle";
    }

    @PostMapping("/delete/{id}")
    public String deleteAppointment(@PathVariable String id, @RequestParam long revision) {
        service.deleteAppointment(id, revision);
        return LIST;
    }

    @ExceptionHandler(DomainException.class)
    public String error(DomainException error, RedirectAttributes redirect) {
        redirect.addFlashAttribute("error", error.getMessage());
        return LIST;
    }
}
