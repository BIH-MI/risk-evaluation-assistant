package org.bihealth.mi.risk_assessment_api.repository.configuration;

import org.bihealth.mi.risk_assessment_api.model.configuration.RiskCategory;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface RiskCategoryRepository extends JpaRepository<RiskCategory, Long> {

    List<RiskCategory> findByConfigurationVersionIsNullAndLegacyConfigurationId(Long configurationId);
}
