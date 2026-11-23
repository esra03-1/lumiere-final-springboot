package com.lumiere.salon;

import jakarta.persistence.*;
import org.hibernate.annotations.Nationalized;
import com.fasterxml.jackson.annotation.JsonIgnore;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "salon_profile")
public class Profile extends BaseEntity {
    @Column(name = "first_name", length = 180)
    @Nationalized
    private String firstName = "";
    @Column(name = "last_name", length = 180)
    @Nationalized
    private String lastName = "";
    @Column(name = "email", length = 180)
    @Nationalized
    private String email = "";
    @Column(name = "phone", length = 180)
    @Nationalized
    private String phone = "";
    @Column(name = "sms")
    private boolean sms;
    @Column(name = "email_notice")
    private boolean emailNotice;
    @JsonIgnore @Lob @Column(name = "photo_data")
    private byte[] photo;

    public String getFirstName() { return firstName; }
    public void setFirstName(String firstName) { this.firstName = firstName; }

    public String getLastName() { return lastName; }
    public void setLastName(String lastName) { this.lastName = lastName; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }

    public boolean isSms() { return sms; }
    public void setSms(boolean sms) { this.sms = sms; }

    public boolean isEmailNotice() { return emailNotice; }
    public void setEmailNotice(boolean emailNotice) { this.emailNotice = emailNotice; }

    @JsonIgnore public byte[] getPhoto() { return photo; }
    public void setPhoto(byte[] photo) { this.photo = photo; }
    @Transient @com.fasterxml.jackson.annotation.JsonProperty(access = com.fasterxml.jackson.annotation.JsonProperty.Access.READ_ONLY)
    public String getImage() { return photo == null || photo.length == 0 ? "" : "media/profile/" + getId(); }
}
