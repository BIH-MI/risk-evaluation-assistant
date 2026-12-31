package org.bihealth.mi.risk_assessment_api.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Request for a copy of a dataset, a recipient, an assessment, or a data sharing activity. The
 * client only chooses the name. Everything else comes from the saved original.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class CopyRequestDTO {
    // Version of the original that the client loaded.
    private Long version;

    @NotBlank(message = "A name is required.")
    @Size(max = 255, message = "The name must not be longer than 255 characters.")
    private String name;
}
