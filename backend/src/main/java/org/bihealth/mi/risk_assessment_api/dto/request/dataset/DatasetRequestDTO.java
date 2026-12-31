package org.bihealth.mi.risk_assessment_api.dto.request.dataset;

import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import org.bihealth.mi.risk_assessment_api.model.dataset.Dataset;

import java.util.List;

/**
 * Request for creating or updating a dataset with its tables and attributes.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class DatasetRequestDTO {
    // Version of the dataset that the client loaded; required for updates.
    private Long version;

    private String name;

    private String description;

    private List<String> sharedUsernames;

    private List<DatasetTableRequestDTO> tables;

    /**
     * Creates an unsaved dataset with its tables and attributes. The service adds the shared users,
     * because their names have to be checked.
     */
    public Dataset toEntity(String creatorUsername) {
        Dataset ds = new Dataset();
        ds.setCreatorUsername(creatorUsername);
        ds.setName(name);
        ds.setDescription(description);

        if (tables != null) {
            tables.forEach(t -> ds.getTables().add(t.toEntity(ds, creatorUsername)));
        }

        return ds;
    }
}
