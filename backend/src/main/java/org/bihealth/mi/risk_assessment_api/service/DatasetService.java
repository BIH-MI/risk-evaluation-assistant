package org.bihealth.mi.risk_assessment_api.service;

import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.bihealth.mi.risk_assessment_api.dto.request.dataset.*;
import org.bihealth.mi.risk_assessment_api.dto.response.DeletionImpactDTO;
import org.bihealth.mi.risk_assessment_api.dto.response.dataset.DatasetResponseDTO;
import org.bihealth.mi.risk_assessment_api.model.assessment.dataset.DatasetAssessment;
import org.bihealth.mi.risk_assessment_api.model.dataset.*;
import org.bihealth.mi.risk_assessment_api.repository.dataset.DatasetRepository;
import org.bihealth.mi.risk_assessment_api.security.AccessPolicy;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

/**
 * Service for dataset metadata and schema management.
 *
 * <p>Datasets are aggregate roots that own tables and attributes. This service
 * applies access rules, converts request DTOs into entity graphs, and keeps the
 * nested table/attribute collections synchronized during updates.</p>
 */
@Service
@Transactional
@RequiredArgsConstructor
public class DatasetService {
    // The same characters that trim() removes in the browser. Unlike String.strip, it
    // includes the non-breaking spaces that some spreadsheets add to column names.
    private static final Pattern SURROUNDING_WHITESPACE =
            Pattern.compile("^[\\s\\p{Z}\\uFEFF]+|[\\s\\p{Z}\\uFEFF]+$");

    // Root dataset repository.
    private final DatasetRepository datasetRepository;

    // Links the names of shared users to their accounts.
    private final UserAccountService userAccountService;

    // Activities that depend on the assessments of a dataset.
    private final DependentActivityService dependentActivityService;

    /**
     * Returns datasets visible to the authenticated user.
     *
     * <p>Admins see all datasets. Regular users see datasets they created or
     * datasets explicitly shared with them.</p>
     */
    @Transactional(readOnly = true)
    public List<DatasetResponseDTO> findDatasets(String username, boolean isAdmin) {
        List<Dataset> datasets = isAdmin
                ? datasetRepository.findAll()
                : datasetRepository.findByCreatorUsernameOrSharedUsernamesContains(username, username);
        return datasets.stream()
                .map(dataset -> toResponse(dataset, username, isAdmin))
                .toList();
    }

    /**
     * Creates a new dataset aggregate from the request DTO.
     */
    public DatasetResponseDTO addDataset(DatasetRequestDTO dto, String username, boolean isAdmin) {
        requireUniqueAttributeNames(tablesOf(dto));

        Dataset dataset = dto.toEntity(username);
        userAccountService.share(dataset, dto.getSharedUsernames());
        return save(dataset, username, isAdmin);
    }

    /**
     * Updates dataset metadata and synchronizes nested tables/attributes.
     *
     * <p>The incoming DTO is treated as the desired schema: missing existing
     * tables/attributes are removed, matching IDs are updated, and new entries
     * are appended.</p>
     */
    public DatasetResponseDTO updateDataset(Long id, DatasetRequestDTO dto, String username, boolean isAdmin) {
        Dataset dataset = findDataset(id);
        AccessPolicy.permissionsFor(dataset, username, isAdmin).requireEdit();
        dataset.requireVersion(dto.getVersion());

        List<DatasetTableRequestDTO> tables = tablesOf(dto);
        requireUniqueAttributeNames(tables);
        applyColumnChangesToAssessments(dataset, tables, username);

        dataset.setName(dto.getName());
        dataset.setDescription(dto.getDescription());
        userAccountService.share(dataset, dto.getSharedUsernames());
        syncTables(dataset, tables, username);
        return save(dataset, username, isAdmin);
    }

    /**
     * Counts the assessments and activities that are deleted together with a dataset.
     */
    @Transactional(readOnly = true)
    public DeletionImpactDTO getDeletionImpact(Long id, String username, boolean isAdmin) {
        Dataset dataset = findDataset(id);
        AccessPolicy.permissionsFor(dataset, username, isAdmin).requireDelete();
        return dependentActivityService.deletionImpact(dataset.getDatasetAssessments(), username);
    }

    /**
     * Deletes a dataset with its assessments and the activities of the user that use them.
     * The deletion is refused if one of the activities is protected.
     */
    public void deleteDataset(Long id, Long version, String username, boolean isAdmin) {
        Dataset dataset = findDataset(id);
        AccessPolicy.permissionsFor(dataset, username, isAdmin).requireDelete();
        dataset.requireVersion(version);

        // The database only accepts this order: activities, assessments, dataset.
        dependentActivityService.deleteUsing(dataset, username);
        dataset.getDatasetAssessments().clear();
        datasetRepository.flush();
        datasetRepository.delete(dataset);
    }

    private Dataset findDataset(Long id) {
        return datasetRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Dataset not found: " + id));
    }

    private DatasetResponseDTO save(Dataset dataset, String username, boolean isAdmin) {
        dataset.markModified(username);
        return toResponse(datasetRepository.saveAndFlush(dataset), username, isAdmin);
    }

    private DatasetResponseDTO toResponse(Dataset dataset, String username, boolean isAdmin) {
        return new DatasetResponseDTO(dataset, AccessPolicy.permissionsFor(dataset, username, isAdmin));
    }

    /**
     * The name of an attribute is its only link to the column of the source file. Every
     * attribute therefore needs a name of its own within its table.
     *
     * <p>Names that only differ in surrounding whitespace look the same and are refused,
     * too. No name is changed here: attributes keep exactly the name that was submitted.</p>
     */
    private void requireUniqueAttributeNames(List<DatasetTableRequestDTO> tables) {
        for (DatasetTableRequestDTO table : tables) {
            Set<String> usedNames = new HashSet<>();
            for (DatasetTableAttributeRequestDTO attribute : attributesOf(table)) {
                String name = attribute.getName() == null
                        ? ""
                        : SURROUNDING_WHITESPACE.matcher(attribute.getName()).replaceAll("");
                if (name.isEmpty()) {
                    throw new IllegalArgumentException("Every attribute needs a name.");
                }
                if (!usedNames.add(name)) {
                    throw new IllegalArgumentException("The attribute name '" + name
                            + "' is used more than once in the table '" + table.getName() + "'.");
                }
            }
        }
    }

    /**
     * Prepares the assessments for changed columns. Accepted activities return to
     * review if a column is removed or if other columns have to be rated.
     */
    private void applyColumnChangesToAssessments(
            Dataset dataset,
            List<DatasetTableRequestDTO> incomingTables,
            String username
    ) {
        List<DatasetTableAttribute> columns = dataset.getTables().stream()
                .flatMap(table -> table.getAttributes().stream())
                .toList();
        List<DatasetTableAttributeRequestDTO> incomingColumns = incomingTables.stream()
                .flatMap(table -> attributesOf(table).stream())
                .toList();

        Set<Long> incomingIds = incomingColumns.stream()
                .map(DatasetTableAttributeRequestDTO::getId)
                .collect(Collectors.toSet());
        Set<Long> removedIds = columns.stream()
                .map(DatasetTableAttribute::getId)
                .filter(id -> !incomingIds.contains(id))
                .collect(Collectors.toSet());

        // New columns have no ID yet. A new column that has to be rated therefore always
        // differs.
        Set<Long> ratedIds = columns.stream()
                .filter(column -> !column.isExcluded())
                .map(DatasetTableAttribute::getId)
                .collect(Collectors.toSet());
        Set<Long> incomingRatedIds = incomingColumns.stream()
                .filter(column -> !Boolean.TRUE.equals(column.getExcluded()))
                .map(DatasetTableAttributeRequestDTO::getId)
                .collect(Collectors.toSet());

        if (removedIds.isEmpty() && ratedIds.equals(incomingRatedIds)) {
            return;
        }

        // The new versions are written first. From then on, nobody can save or accept
        // an assessment that was opened with the previous columns.
        List<DatasetAssessment> assessments = dataset.getDatasetAssessments();
        assessments.forEach(assessment -> assessment.markModified(username));
        datasetRepository.flush();
        dependentActivityService.reopenUsing(assessments, username);

        // Ratings refer to their column without a database cascade. They have to be
        // deleted before the column, and activity-specific ratings before both.
        dependentActivityService.removeRatings(assessments, removedIds, username);
        for (DatasetAssessment assessment : assessments) {
            assessment.getTableAssessments().forEach(table -> table.getAttributes().removeIf(
                    rating -> removedIds.contains(rating.getAttribute().getId())));
            assessment.getTableAssessments().removeIf(table -> table.getAttributes().isEmpty());
        }
        datasetRepository.flush();
    }

    private void syncTables(Dataset dataset, List<DatasetTableRequestDTO> tableDTOs, String username) {
        Map<Long, DatasetTable> tablesById = dataset.getTables().stream()
                .collect(Collectors.toMap(DatasetTable::getId, table -> table));
        Set<Long> incomingTableIds = tableDTOs.stream()
                .map(DatasetTableRequestDTO::getId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());

        dataset.getTables().removeIf(table -> !incomingTableIds.contains(table.getId()));

        for (DatasetTableRequestDTO tableDTO : tableDTOs) {
            DatasetTable existingTable = tableDTO.getId() == null
                    ? null
                    : tablesById.get(tableDTO.getId());

            if (existingTable != null) {
                syncExistingTable(existingTable, tableDTO);
            } else {
                dataset.getTables().add(tableDTO.toEntity(dataset, username));
            }
        }
    }

    private void syncExistingTable(DatasetTable table, DatasetTableRequestDTO tableDTO) {
        table.setName(tableDTO.getName());
        syncAttributes(table, attributesOf(tableDTO));
    }

    private List<DatasetTableRequestDTO> tablesOf(DatasetRequestDTO datasetDTO) {
        return datasetDTO.getTables() != null ? datasetDTO.getTables() : List.of();
    }

    private List<DatasetTableAttributeRequestDTO> attributesOf(DatasetTableRequestDTO tableDTO) {
        return tableDTO.getAttributes() != null ? tableDTO.getAttributes() : List.of();
    }

    private void syncAttributes(DatasetTable table, List<DatasetTableAttributeRequestDTO> attributeDTOs) {
        Map<Long, DatasetTableAttribute> attributesById = table.getAttributes().stream()
                .collect(Collectors.toMap(DatasetTableAttribute::getId, attribute -> attribute));
        Set<Long> incomingAttributeIds = attributeDTOs.stream()
                .map(DatasetTableAttributeRequestDTO::getId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());

        table.getAttributes().removeIf(attribute -> !incomingAttributeIds.contains(attribute.getId()));

        for (DatasetTableAttributeRequestDTO attributeDTO : attributeDTOs) {
            DatasetTableAttribute existingAttribute = attributeDTO.getId() == null
                    ? null
                    : attributesById.get(attributeDTO.getId());

            if (existingAttribute != null) {
                // The statistics were calculated from the file at registration. Later
                // edits have no access to the file and must not change them.
                attributeDTO.applySchemaTo(existingAttribute);
            } else {
                table.getAttributes().add(attributeDTO.toEntity(table));
            }
        }
    }
}
