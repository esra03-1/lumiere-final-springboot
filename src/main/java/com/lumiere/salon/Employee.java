package com.lumiere.salon;

import jakarta.persistence.*;
import org.hibernate.annotations.Nationalized;
import com.fasterxml.jackson.annotation.JsonIgnore;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "salon_employee")
public class Employee extends BaseEntity {
    @Column(name = "name", length = 180)
    @Nationalized
    private String name = "";
    @Column(name = "specialty", length = 180)
    @Nationalized
    private String specialty = "";
    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "salon_employee_categories", joinColumns = @JoinColumn(name = "owner_id"))
    @Column(name = "item_value", length = 100)
    @Nationalized
    private List<String> categories = new ArrayList<>();
    @Column(name = "email", length = 180)
    @Nationalized
    private String email = "";
    @Column(name = "phone", length = 180)
    @Nationalized
    private String phone = "";
    @Column(name = "days", length = 180)
    @Nationalized
    private String days = "";
    @Column(name = "status", length = 180)
    @Nationalized
    private String status = "";
    @Column(name = "image", length = 180)
    @Nationalized
    private String image = "";
    @Column(name = "bio", length = 2000)
    @Nationalized
    private String bio = "";

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getSpecialty() { return specialty; }
    public void setSpecialty(String specialty) { this.specialty = specialty; }

    public List<String> getCategories() { return categories; }
    public void setCategories(List<String> categories) { this.categories = categories; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }

    public String getDays() { return days; }
    public void setDays(String days) { this.days = days; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getImage() { return image; }
    public void setImage(String image) { this.image = image; }

    public String getBio() { return bio; }
    public void setBio(String bio) { this.bio = bio; }
}
