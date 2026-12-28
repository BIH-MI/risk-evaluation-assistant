package org.bihealth.mi.risk_assessment_api.repository.configuration;

import org.bihealth.mi.risk_assessment_api.model.configuration.ConfigurationVersion;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ConfigurationVersionRepository extends JpaRepository<ConfigurationVersion, Long> {
    // Latest version including a draft. All other queries by configuration tell drafts
    // and published versions apart.
    Optional<ConfigurationVersion> findTopByConfigurationIdOrderByVersionNumberDesc(Long configurationId);
    Optional<ConfigurationVersion> findTopByConfigurationIdAndDraftFalseOrderByVersionNumberDesc(Long configurationId);
    Optional<ConfigurationVersion> findByConfigurationIdAndDraftTrue(Long configurationId);
    Optional<ConfigurationVersion> findByIdAndConfigurationIdAndDraftFalse(Long id, Long configurationId);
    List<ConfigurationVersion> findDistinctByQuestionsDisplayOrderLessThan(int displayOrder);
}
