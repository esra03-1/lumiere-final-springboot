package com.lumiere.salon;

import jakarta.persistence.*;
import org.hibernate.annotations.Nationalized;
import com.fasterxml.jackson.annotation.JsonIgnore;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "salon_treatment")
public class Treatment extends BaseEntity {
    @Column(name = "name", length = 180)
    @Nationalized
    private String name = "";
    @Column(name = "category", length = 180)
    @Nationalized
    private String category = "";
    @Column(name = "duration")
    private int duration;
    @Column(name = "price", precision = 14, scale = 2)
    private BigDecimal price = BigDecimal.ZERO;
    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "salon_treatment_experts", joinColumns = @JoinColumn(name = "owner_id"))
    @Column(name = "item_value", length = 100)
    @Nationalized
    private List<String> experts = new ArrayList<>();
    @Column(name = "status", length = 180)
    @Nationalized
    private String status = "";
    @Column(name = "image", length = 180)
    @Nationalized
    private String image = "";
    @Column(name = "description", length = 2000)
    @Nationalized
    private String description = "";

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }

    public int getDuration() { return duration; }
    public void setDuration(int duration) { this.duration = duration; }

    public BigDecimal getPrice() { return price; }
    public void setPrice(BigDecimal price) { this.price = price; }

    public List<String> getExperts() { return experts; }
    public void setExperts(List<String> experts) { this.experts = experts; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getImage() { return image; }
    public void setImage(String image) { this.image = image; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
}
