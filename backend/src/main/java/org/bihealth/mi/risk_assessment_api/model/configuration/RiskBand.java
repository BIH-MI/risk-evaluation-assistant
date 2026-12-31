package org.bihealth.mi.risk_assessment_api.model.configuration;

import com.fasterxml.jackson.annotation.JsonBackReference;
import jakarta.persistence.*;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

/**
 * One band of a category. It assigns a label such as LOW, MEDIUM, or HIGH to a range of normalized
 * scores. Matrix conditions and thresholds refer to these labels.
 */
@Getter
@Setter
@Entity
@Table(name = "risk_bands")
public class RiskBand {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id", nullable = false)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "category_id", nullable = false)
    @JsonBackReference
    private RiskCategory category;

    // Optional representative numeric value for the band.
    @Column(name = "value")
    private Double value = 0.0;

    @Column(name = "label", nullable = false)
    @NotNull
    private String label;

    @Column(name = "description")
    private String description;

    // Range of the normalized score from 0 to 100. The maximum belongs to the next band; only the
    // highest band includes it.
    @Column(name = "range_minimum", nullable = false)
    private double rangeMinimum;

    @Column(name = "range_maximum", nullable = false)
    private double rangeMaximum;

    // Stored for completeness. The user interface uses its own colors.
    @Column(name = "color_code")
    private String color;

    @Transient
    public double getRangeMidpoint() {
        return (rangeMinimum + rangeMaximum) / 2.0;
    }
}
