package org.bihealth.mi.risk_assessment_api.model.recipient;

import com.fasterxml.jackson.annotation.JsonManagedReference;
import jakarta.persistence.*;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;
import org.bihealth.mi.risk_assessment_api.model.EditableEntity;
import org.bihealth.mi.risk_assessment_api.model.Shareable;
import org.bihealth.mi.risk_assessment_api.model.assessment.recipient.RecipientAssessment;
import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

import java.util.*;

/**
 * An organization or group that receives data. Several assessments can refer to it.
 */
@Getter
@Setter
@Entity
@Table(name = "recipients")
public class Recipient extends EditableEntity implements Shareable {

    // Usernames with explicit access to this recipient in addition to the creator.
    @ElementCollection
    @CollectionTable(
            name = "recipient_shared_users",
            joinColumns = @JoinColumn(name = "recipient_id")
    )
    @Column(name = "username")
    @OnDelete(action = OnDeleteAction.CASCADE)
    private Set<String> sharedUsernames = new HashSet<>();

    @Column(name = "organization", nullable = false)
    @NotNull
    private String organization;

    @Column(name = "organization_link", length = 255)
    private String organizationLink;

    @OneToMany(mappedBy = "recipient", cascade = CascadeType.ALL, orphanRemoval = true)
    @JsonManagedReference
    @OnDelete(action = OnDeleteAction.CASCADE)
    private List<RecipientAssessment> assessments = new ArrayList<>();

}
