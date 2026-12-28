package org.bihealth.mi.risk_assessment_api.model.activity;

import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * Copy of an activity, its assessments, and its result at the time of an acceptance.
 *
 * <p>A snapshot is never changed. It is stored as text and not as references, so
 * later edits of the assessments do not affect it. It is deleted together with its
 * review entry.</p>
 */
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Entity
@Table(name = "activity_snapshots")
public class ActivitySnapshot {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // ActivitySnapshotDTO as JSON.
    @Column(name = "content", nullable = false, updatable = false, columnDefinition = "text")
    private String content;

    public ActivitySnapshot(String content) {
        this.content = content;
    }
}
