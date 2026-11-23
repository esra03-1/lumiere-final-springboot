package com.lumiere.salon;

import jakarta.persistence.*;
import org.hibernate.annotations.Nationalized;
import com.fasterxml.jackson.annotation.JsonIgnore;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "salon_customer")
public class Customer extends BaseEntity {
    @Column(name = "name", length = 180)
    @Nationalized
    private String name = "";
    @Column(name = "email", length = 180)
    @Nationalized
    private String email = "";
    @Column(name = "phone", length = 180)
    @Nationalized
    private String phone = "";
    @Column(name = "joined", length = 180)
    @Nationalized
    private String joined = "";
    @Column(name = "status", length = 180)
    @Nationalized
    private String status = "";

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }

    public String getJoined() { return joined; }
    public void setJoined(String joined) { this.joined = joined; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
}
