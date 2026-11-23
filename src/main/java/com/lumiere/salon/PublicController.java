package com.lumiere.salon;

import org.springframework.ui.Model;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class PublicController {
    private final PageModel pages;

    public PublicController(PageModel pages) {
        this.pages = pages;
    }

    @GetMapping({"/", "/index.html"})
    public String home(Model model) {
        return pages.view("index", model);
    }

    @GetMapping({"/login", "/login.html"})
    public String login(Model model) {
        model.addAttribute("loginForm", new LoginForm(""));
        return pages.view("login", model);
    }

    @GetMapping({"/register", "/register.html"})
    public String register(Model model) {
        return pages.view("register", model);
    }
    @GetMapping("/reset-password")
    public String resetPassword(Model model) { return pages.view("reset-password", model); }
}
