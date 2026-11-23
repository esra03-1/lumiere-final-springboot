package com.lumiere.salon;

import jakarta.validation.Valid;
import java.util.Map;
import org.springframework.ui.Model;
import org.springframework.stereotype.Controller;
import org.springframework.validation.BindingResult;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;

@Controller
@RequestMapping({"/customer", "/pages/customer"})
public class CustomerController {
    private final PageModel pages;
    private final SalonService salon;

    public CustomerController(PageModel pages, SalonService salon) {
        this.pages = pages;
        this.salon = salon;
    }

    @GetMapping({"/{page:dashboard|appointments|appointment-detail|services|favorites|history|reviews|profile}",
            "/{page:dashboard|appointments|appointment-detail|services|favorites|history|reviews|profile}.html"})
    public String page(@PathVariable("page") String page, Model model) {
        return pages.view("customer-" + page, model);
    }

    @GetMapping({"/booking", "/booking.html"})
    public String booking(Model model) {
        model.addAttribute("bookingForm", new BookingForm("", "", "", "", "", "SMS", "", false, null));
        return pages.view("customer-booking", model);
    }

    @PostMapping("/booking/save")
    public String book(@Valid @ModelAttribute("bookingForm") BookingForm form, BindingResult result,
            Model model, RedirectAttributes redirect) {
        if (!result.hasErrors()) {
            try {
                redirect.addFlashAttribute("bookedAppointmentId", salon.book(form));
                return "redirect:/customer/booking";
            } catch (DomainException error) {
                result.reject("booking", error.getMessage());
            }
        }
        return pages.view("customer-booking", model);
    }

    @PostMapping("/appointments/{id}/schedule")
    public String reschedule(@PathVariable("id") String id,
            @Valid @ModelAttribute BookingForm.Schedule form, BindingResult result,
            @RequestParam(name = "origin", defaultValue = "") String origin, RedirectAttributes redirect) {
        if (result.hasErrors()) {
            redirect.addFlashAttribute("scheduleError", "Geçerli bir tarih ve saat seçip yeniden deneyin.");
        } else {
            try {
                salon.reschedule(id, form);
                redirect.addFlashAttribute("scheduleNotice", "Randevu başarıyla güncellendi.");
            } catch (DomainException error) {
                redirect.addFlashAttribute("scheduleError", error.getMessage());
                redirect.addFlashAttribute("scheduleDraft", Map.of("id", id, "date", form.date(), "time", form.time()));
            }
        }
        if ("appointment-detail".equals(origin)) {
            redirect.addAttribute("id", id);
            return "redirect:/customer/appointment-detail";
        }
        return "redirect:/customer/appointments";
    }
}
