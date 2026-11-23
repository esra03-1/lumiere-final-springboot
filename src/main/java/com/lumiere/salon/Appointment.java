package com.lumiere.salon;

import jakarta.persistence.*;
import org.hibernate.annotations.Nationalized;
import com.fasterxml.jackson.annotation.JsonIgnore;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "salon_appointment")
public class Appointment extends BaseEntity {
    @Column(name = "customer_id", length = 100)
    @Nationalized
    private String customerId = "";
    @Column(name = "employee_id", length = 100)
    @Nationalized
    private String employeeId = "";
    @Column(name = "service_id", length = 100)
    @Nationalized
    private String serviceId = "";
    @Column(name = "record_date", length = 180)
    @Nationalized
    private String date = "";
    @Column(name = "record_time", length = 180)
    @Nationalized
    private String time = "";
    @Column(name = "duration")
    private int duration;
    @Column(name = "price", precision = 14, scale = 2)
    private BigDecimal price = BigDecimal.ZERO;
    @Column(name = "discount", precision = 14, scale = 2)
    private BigDecimal discount = BigDecimal.ZERO;
    @Column(name = "code", length = 180)
    @Nationalized
    private String code = "";
    @Column(name = "status", length = 180)
    @Nationalized
    private String status = "";
    @Column(name = "created", length = 180)
    @Nationalized
    private String created = "";
    @Column(name = "reminder")
    private boolean reminder;
    @Column(name = "note", length = 2000)
    @Nationalized
    private String note = "";
    @Column(name = "contact", length = 180)
    @Nationalized
    private String contact = "";
    @Column(name = "process_note", length = 2000)
    @Nationalized
    private String processNote = "";
    @Column(name = "preferences", length = 2000)
    @Nationalized
    private String preferences = "";
    @Column(name = "products", length = 2000)
    @Nationalized
    private String products = "";
    @Column(name = "completion_note", length = 2000)
    @Nationalized
    private String completionNote = "";
    @Column(name = "next_suggestion", length = 2000)
    @Nationalized
    private String nextSuggestion = "";

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "customer_id", insertable = false, updatable = false)
    private Customer customer;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "employee_id", insertable = false, updatable = false)
    private Employee employee;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "service_id", insertable = false, updatable = false)
    private Treatment treatment;

    public String getCustomerId() { return customerId; }
    public void setCustomerId(String customerId) { this.customerId = customerId; }

    public String getEmployeeId() { return employeeId; }
    public void setEmployeeId(String employeeId) { this.employeeId = employeeId; }

    public String getServiceId() { return serviceId; }
    public void setServiceId(String serviceId) { this.serviceId = serviceId; }

    public String getDate() { return date; }
    public void setDate(String date) { this.date = date; }

    public String getTime() { return time; }
    public void setTime(String time) { this.time = time; }

    public int getDuration() { return duration; }
    public void setDuration(int duration) { this.duration = duration; }

    public BigDecimal getPrice() { return price; }
    public void setPrice(BigDecimal price) { this.price = price; }

    public BigDecimal getDiscount() { return discount; }
    public void setDiscount(BigDecimal discount) { this.discount = discount; }

    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getCreated() { return created; }
    public void setCreated(String created) { this.created = created; }

    public boolean isReminder() { return reminder; }
    public void setReminder(boolean reminder) { this.reminder = reminder; }

    public String getNote() { return note; }
    public void setNote(String note) { this.note = note; }

    public String getContact() { return contact; }
    public void setContact(String contact) { this.contact = contact; }

    public String getProcessNote() { return processNote; }
    public void setProcessNote(String processNote) { this.processNote = processNote; }

    public String getPreferences() { return preferences; }
    public void setPreferences(String preferences) { this.preferences = preferences; }

    public String getProducts() { return products; }
    public void setProducts(String products) { this.products = products; }

    public String getCompletionNote() { return completionNote; }
    public void setCompletionNote(String completionNote) { this.completionNote = completionNote; }

    public String getNextSuggestion() { return nextSuggestion; }
    public void setNextSuggestion(String nextSuggestion) { this.nextSuggestion = nextSuggestion; }
}
