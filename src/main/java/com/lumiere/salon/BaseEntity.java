package com.lumiere.salon;

import jakarta.persistence.*;
import org.hibernate.annotations.Nationalized;

@MappedSuperclass
public abstract class BaseEntity {
    @Id
    @Column(length = 100, nullable = false)
    @Nationalized
    private String id;
    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
}
