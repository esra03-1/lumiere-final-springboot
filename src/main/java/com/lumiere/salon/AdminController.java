package com.lumiere.salon;

import org.springframework.ui.Model;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;

@Controller
@RequestMapping({"/admin", "/pages/admin"})
public class AdminController {
    private final PageModel pages;

    public AdminController(PageModel pages) {
        this.pages = pages;
    }

    @GetMapping({"/{page:dashboard|appointments|appointment-detail|customers|employees|services|products|campaigns|payments|reports|settings|profile}",
            "/{page:dashboard|appointments|appointment-detail|customers|employees|services|products|campaigns|payments|reports|settings|profile}.html"})
    public String page(@PathVariable("page") String page, Model model) {
        return pages.view("admin-" + page, model);
    }
}
