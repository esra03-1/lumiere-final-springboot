package com.lumiere.salon;

import jakarta.persistence.*;
import org.hibernate.annotations.Nationalized;
import com.fasterxml.jackson.annotation.JsonIgnore;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "salon_salon_settings")
public class SalonSettings extends BaseEntity {
    @Column(name = "name", length = 180)
    @Nationalized
    private String name = "";
    @Column(name = "address", length = 2000)
    @Nationalized
    private String address = "";
    @Column(name = "phone", length = 180)
    @Nationalized
    private String phone = "";
    @Column(name = "email", length = 180)
    @Nationalized
    private String email = "";
    @Column(name = "opening", length = 180)
    @Nationalized
    private String opening = "";
    @Column(name = "closing", length = 180)
    @Nationalized
    private String closing = "";
    @Column(name = "days", length = 180)
    @Nationalized
    private String days = "";
    @Column(name = "revision")
    private long revision;

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }

    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getOpening() { return opening; }
    public void setOpening(String opening) { this.opening = opening; }

    public String getClosing() { return closing; }
    public void setClosing(String closing) { this.closing = closing; }

    public String getDays() { return days; }
    public void setDays(String days) { this.days = days; }

    public long getRevision() { return revision; }
    public void setRevision(long revision) { this.revision = revision; }
}
