package org.bihealth.mi.risk_assessment_api.repository.dataset;

import org.bihealth.mi.risk_assessment_api.model.dataset.DatasetTable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DatasetTableRepository extends JpaRepository<DatasetTable, Long> {
}