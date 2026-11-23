package com.lumiere.salon;

import org.springframework.ui.Model;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;

@Controller
@RequestMapping({"/employee", "/pages/employee"})
public class EmployeeController {
    private final PageModel pages;

    public EmployeeController(PageModel pages) {
        this.pages = pages;
    }

    @GetMapping({"/{page:dashboard|calendar|appointments|today|appointment-detail|customers|services|history|profile}",
            "/{page:dashboard|calendar|appointments|today|appointment-detail|customers|services|history|profile}.html"})
    public String page(@PathVariable("page") String page, Model model) {
        return pages.view("employee-" + page, model);
    }
}
