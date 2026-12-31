package org.bihealth.mi.risk_assessment_api.dto.request.dataset;

import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import org.bihealth.mi.risk_assessment_api.model.dataset.Dataset;
import org.bihealth.mi.risk_assessment_api.model.dataset.DatasetTable;

import java.util.List;

/**
 * Represents a single table within a dataset creation or update request.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class DatasetTableRequestDTO {
    // Existing table ID when updating; omitted for new tables.
    private Long id;

    private String name;

    private List<DatasetTableAttributeRequestDTO> attributes;

    /**
     * Creates an unsaved table with its attributes.
     */
    public DatasetTable toEntity(Dataset parent, String creatorUsername) {
        DatasetTable tbl = new DatasetTable();
        tbl.setDataset(parent);
        tbl.setCreatorUsername(creatorUsername);
        tbl.setName(name);

        if (attributes != null) {
            attributes.forEach(a -> tbl.getAttributes().add(a.toEntity(tbl)));
        }

        return tbl;
    }
}
