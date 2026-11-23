package com.lumiere.salon;

import jakarta.persistence.*;
import org.hibernate.annotations.Nationalized;
import com.fasterxml.jackson.annotation.JsonIgnore;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "salon_review")
public class Review extends BaseEntity {
    @Column(name = "appointment_id", length = 100, unique = true)
    @Nationalized
    private String appointmentId = "";
    @Column(name = "stars")
    private int stars;
    @Column(name = "comment", length = 2000)
    @Nationalized
    private String comment = "";
    @Column(name = "record_date", length = 180)
    @Nationalized
    private String date = "";

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "appointment_id", insertable = false, updatable = false)
    private Appointment appointment;

    public String getAppointmentId() { return appointmentId; }
    public void setAppointmentId(String appointmentId) { this.appointmentId = appointmentId; }

    public int getStars() { return stars; }
    public void setStars(int stars) { this.stars = stars; }

    public String getComment() { return comment; }
    public void setComment(String comment) { this.comment = comment; }

    public String getDate() { return date; }
    public void setDate(String date) { this.date = date; }
}
