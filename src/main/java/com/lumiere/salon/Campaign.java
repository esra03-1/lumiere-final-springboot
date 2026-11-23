package com.lumiere.salon;

import jakarta.persistence.*;
import org.hibernate.annotations.Nationalized;
import com.fasterxml.jackson.annotation.JsonIgnore;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "salon_campaign")
public class Campaign extends BaseEntity {
    @Column(name = "name", length = 180)
    @Nationalized
    private String name = "";
    @Column(name = "description", length = 2000)
    @Nationalized
    private String description = "";
    @Column(name = "code", length = 180)
    @Nationalized
    private String code = "";
    @Column(name = "record_type", length = 180)
    @Nationalized
    private String type = "";
    @Column(name = "record_value", precision = 14, scale = 2)
    private BigDecimal value = BigDecimal.ZERO;
    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "salon_campaign_services", joinColumns = @JoinColumn(name = "owner_id"))
    @Column(name = "item_value", length = 100)
    @Nationalized
    private List<String> services = new ArrayList<>();
    @Column(name = "record_start", length = 180)
    @Nationalized
    private String start = "";
    @Column(name = "record_end", length = 180)
    @Nationalized
    private String end = "";
    @Column(name = "status", length = 180)
    @Nationalized
    private String status = "";

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }

    public String getType() { return type; }
    public void setType(String type) { this.type = type; }

    public BigDecimal getValue() { return value; }
    public void setValue(BigDecimal value) { this.value = value; }

    public List<String> getServices() { return services; }
    public void setServices(List<String> services) { this.services = services; }

    public String getStart() { return start; }
    public void setStart(String start) { this.start = start; }

    public String getEnd() { return end; }
    public void setEnd(String end) { this.end = end; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
}
