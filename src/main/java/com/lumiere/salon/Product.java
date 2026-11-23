package com.lumiere.salon;

import jakarta.persistence.*;
import org.hibernate.annotations.Nationalized;
import com.fasterxml.jackson.annotation.JsonIgnore;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "salon_product")
public class Product extends BaseEntity {
    @Column(name = "name", length = 180)
    @Nationalized
    private String name = "";
    @Column(name = "category", length = 180)
    @Nationalized
    private String category = "";
    @Column(name = "brand", length = 180)
    @Nationalized
    private String brand = "";
    @Column(name = "stock")
    private int stock;
    @Column(name = "minimum")
    private int minimum;
    @Column(name = "price", precision = 14, scale = 2)
    private BigDecimal price = BigDecimal.ZERO;
    @Column(name = "expiry", length = 180)
    @Nationalized
    private String expiry = "";
    @Column(name = "status", length = 180)
    @Nationalized
    private String status = "";

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }

    public String getBrand() { return brand; }
    public void setBrand(String brand) { this.brand = brand; }

    public int getStock() { return stock; }
    public void setStock(int stock) { this.stock = stock; }

    public int getMinimum() { return minimum; }
    public void setMinimum(int minimum) { this.minimum = minimum; }

    public BigDecimal getPrice() { return price; }
    public void setPrice(BigDecimal price) { this.price = price; }

    public String getExpiry() { return expiry; }
    public void setExpiry(String expiry) { this.expiry = expiry; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
}
