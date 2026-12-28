package org.bihealth.mi.risk_assessment_api.repository.configuration;

import jakarta.persistence.LockModeType;
import org.bihealth.mi.risk_assessment_api.model.configuration.Configuration;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface RiskConfigurationRepository extends JpaRepository<Configuration, Long> {

    /**
     * Loads a configuration in order to change it. Its row stays locked until the end of
     * the transaction, so a second change waits and then sees the result of the first.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<Configuration> findWithLockById(Long id);
}
