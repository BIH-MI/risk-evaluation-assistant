package org.bihealth.mi.risk_assessment_api.model.scoring;

import com.fasterxml.jackson.annotation.JsonBackReference;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

/**
 * One selectable score of a dimension. Options belong to a version, so that assessments keep their
 * scale when an administrator changes the scoring system.
 */
@Getter
@Setter
@Entity
@Table(
        name = "attribute_scoring_options",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uk_attribute_scoring_option_value",
                        columnNames = {"version_id", "dimension", "score_value"}
                )
        }
)
public class AttributeScoringOption {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id", updatable = false, nullable = false)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "version_id", nullable = false)
    @JsonBackReference
    private AttributeScoringSystemVersion version;

    @Enumerated(EnumType.STRING)
    @Column(name = "dimension", nullable = false, length = 40)
    private AttributeScoringDimension dimension;

    @Column(name = "display_label", nullable = false)
    private String label;

    @Column(name = "score_value", nullable = false)
    private Double value;

    @Column(name = "description", length = 2000)
    private String description;

    @Column(name = "display_order", nullable = false)
    private Integer displayOrder;
}
