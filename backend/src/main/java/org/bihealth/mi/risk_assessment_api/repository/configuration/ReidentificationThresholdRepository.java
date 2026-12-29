package org.bihealth.mi.risk_assessment_api.repository.configuration;

import org.bihealth.mi.risk_assessment_api.model.configuration.ReidentificationThreshold;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ReidentificationThresholdRepository extends JpaRepository<ReidentificationThreshold, Integer> {

    List<ReidentificationThreshold> findByConfigurationVersionIsNullAndLegacyConfigurationId(Long configurationId);
}
