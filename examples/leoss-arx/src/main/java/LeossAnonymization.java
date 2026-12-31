import org.deidentifier.arx.ARXAnonymizer;
import org.deidentifier.arx.ARXConfiguration;
import org.deidentifier.arx.ARXConfiguration.AnonymizationAlgorithm;
import org.deidentifier.arx.ARXLattice.ARXNode;
import org.deidentifier.arx.ARXResult;
import org.deidentifier.arx.AttributeType;
import org.deidentifier.arx.AttributeType.Hierarchy;
import org.deidentifier.arx.Data;
import org.deidentifier.arx.DataHandle;
import org.deidentifier.arx.criteria.AverageReidentificationRisk;
import org.deidentifier.arx.criteria.KAnonymity;
import org.deidentifier.arx.metric.Metric;
import org.deidentifier.arx.metric.Metric.AggregateFunction;

import java.io.IOException;
import java.nio.file.DirectoryStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.TreeSet;

/**
 * Anonymizes the LEOSS example dataset with ARX, once for every requirement in
 * requirements.csv. Start it with run.sh.
 */
public class LeossAnonymization {

    static final Path REQUIREMENTS = Path.of("configurations", "requirements.csv");
    static final Path ATTRIBUTES = Path.of("configurations", "attributes.csv");
    static final String DATA_SEPARATOR = ";";

    private static final Path OUTPUT = Path.of("output");
    // Only the releases contain patient-level data. They have their own folder, so that they are
    // not mixed with the aggregate results.
    private static final Path RELEASES = OUTPUT.resolve("releases");
    static final Path RESULTS = OUTPUT.resolve("results");
    private static final Path SUMMARY = RESULTS.resolve("summary.csv");

    // Only files of these types in these folders are deleted before a new run.
    private static final List<String> FOLDERS = List.of("", "releases", "results", "figures", "tables",
            "publication/main/figures", "publication/main/tables", "publication/supplementary/figures",
            "publication/supplementary/tables", "publication/captions");
    private static final String FILE_TYPES = "*.{csv,html,txt,pdf,svg,png,tif,docx}";

    // These settings do not come from REA. They were chosen for this example.
    static final double SUPPRESSION_LIMIT = 0.1;
    static final double EQUAL_WEIGHTS = 0.5;

    public static void main(String[] args) throws IOException {
        try {
            System.exit(run(Path.of(args[0])) ? 0 : 1);
        } catch (IllegalArgumentException e) {
            System.err.println("Error: " + e.getMessage());
            System.exit(1);
        }
    }

    /** Returns true if all releases meet their requirement. */
    private static boolean run(Path inputFile) throws IOException {
        clearOutput(inputFile);
        List<Requirement> requirements = Requirement.readAll(REQUIREMENTS);
        List<Attribute> attributes = Attribute.readAll(ATTRIBUTES);
        Table data = prepare(Table.read(inputFile, DATA_SEPARATOR), attributes);

        List<Map<String, Object>> results = new ArrayList<>();
        for (Requirement requirement : requirements) {
            results.add(release(requirement, data, attributes));
        }
        writeResults(results, SUMMARY);

        long passed = results.stream().filter(result -> result.get("verification").equals("passed")).count();
        System.out.printf("%n%d of %d releases meet their requirement. Summary: %s%n",
                passed, results.size(), SUMMARY);
        return passed == results.size();
    }

    /**
     * Deletes the results of the last run, including the report, the figures, the tables and the
     * publication files that run_all.sh creates from them. A failed run therefore leaves no old
     * results behind.
     */
    private static void clearOutput(Path inputFile) throws IOException {
        Files.createDirectories(RELEASES);
        Files.createDirectories(RESULTS);
        if (inputFile.toRealPath().startsWith(OUTPUT.toRealPath())) {
            throw new IllegalArgumentException("The input file must not be in the output folder.");
        }
        for (String name : FOLDERS) {
            Path folder = OUTPUT.resolve(name);
            if (Files.isDirectory(folder)) {
                try (DirectoryStream<Path> files = Files.newDirectoryStream(folder, FILE_TYPES)) {
                    for (Path file : files) {
                        Files.delete(file);
                    }
                }
            }
        }
    }

    /** Checks the input and leaves out the columns that must not be released. */
    static Table prepare(Table input, List<Attribute> attributes) {
        if (!input.header().equals(attributes.stream().map(Attribute::column).toList())) {
            throw new IllegalArgumentException("The columns of the input file differ from attributes.csv.");
        }
        if (input.rows().isEmpty()) {
            throw new IllegalArgumentException("The input file contains no records.");
        }
        System.out.printf("Input: %d records, %d columns%n", input.rows().size(), input.header().size());
        return input.select(attributes.stream()
                .filter(attribute -> !attribute.removed()).map(Attribute::column).toList());
    }

    /** Creates and checks the release for one requirement. Returns its row of the summary. */
    private static Map<String, Object> release(Requirement requirement, Table data, List<Attribute> attributes)
            throws IOException {
        long start = System.nanoTime();
        Data arxData = toArxData(data, attributes);
        ARXConfiguration configuration = configure(requirement);

        long anonymizationStart = System.nanoTime();
        ARXResult result = new ARXAnonymizer().anonymize(arxData, configuration);
        double anonymizationSeconds = secondsSince(anonymizationStart);
        if (!result.isResultAvailable()) {
            throw new IllegalArgumentException("ARX finds no solution for "
                    + requirement.scenarioName() + ", " + requirement.configurationName() + ".");
        }

        // The check reads the written file, so that it sees exactly what would be released.
        Path file = RELEASES.resolve(requirement.scenario() + "_" + requirement.configuration() + ".csv");
        withoutSuppressedRecords(data.header(), result.getOutput(false)).write(file, DATA_SEPARATOR);
        ReleaseCheck check = ReleaseCheck.of(Table.read(file, DATA_SEPARATOR), attributes, requirement);
        if (!check.passed()) {
            Files.delete(file);
        }

        Map<String, Object> summary = summarize(requirement, data.rows().size(), check);
        ARXNode transformation = result.getGlobalOptimum();
        for (Attribute attribute : attributes) {
            if (attribute.isQuasiIdentifier()) {
                int level = transformation.getGeneralization(attribute.column());
                summary.put(attribute.hierarchy() + "_level", Hierarchies.LEVELS.get(attribute.hierarchy()).get(level));
            }
        }
        summary.put("information_loss", transformation.getHighestScore());
        summary.put("verification", check.passed() ? "passed" : "failed: " + String.join("; ", check.problems()));
        summary.put("anonymization_seconds", String.format(Locale.ROOT, "%.3f", anonymizationSeconds));
        summary.put("total_seconds", String.format(Locale.ROOT, "%.3f", secondsSince(start)));
        print(requirement, summary);
        return summary;
    }

    static Data toArxData(Table data, List<Attribute> attributes) {
        List<String[]> rows = new ArrayList<>(data.rows());
        rows.add(0, data.header().toArray(String[]::new));
        Data arxData = Data.create(rows);
        for (Attribute attribute : attributes) {
            if (!attribute.removed()) {
                arxData.getDefinition().setAttributeType(attribute.column(), attribute.isQuasiIdentifier()
                        ? buildHierarchy(data, attribute) : AttributeType.INSENSITIVE_ATTRIBUTE);
            }
        }
        return arxData;
    }

    /**
     * Lists the generalizations of every value that occurs in the input. The information loss
     * depends on this list, because ARX measures how many of its values a group covers.
     */
    private static Hierarchy buildHierarchy(Table data, Attribute attribute) {
        Set<String> values = new TreeSet<>();
        for (String[] row : data.rows()) {
            values.add(data.value(row, attribute.column()));
        }
        return Hierarchy.create(values.stream()
                .map(value -> Hierarchies.generalize(attribute.hierarchy(), value)).toList());
    }

    static ARXConfiguration configure(Requirement requirement) {
        ARXConfiguration configuration = ARXConfiguration.create();

        // From REA. For a public release, k-anonymity alone limits the maximum risk to 1 / k.
        configuration.addPrivacyModel(new KAnonymity(requirement.minClassSize()));
        if (requirement.riskMetric().equals(Requirement.AVERAGE)) {
            configuration.addPrivacyModel(new AverageReidentificationRisk(requirement.riskThreshold()));
        }

        // Chosen for this example. All values of a column get the same level. Of all
        // combinations of levels that meet the requirement, ARX selects the one with the lowest loss.
        configuration.setAlgorithm(AnonymizationAlgorithm.OPTIMAL);
        configuration.setSuppressionLimit(SUPPRESSION_LIMIT);
        configuration.setQualityModel(Metric.createLossMetric(EQUAL_WEIGHTS, AggregateFunction.GEOMETRIC_MEAN));
        return configuration;
    }

    /** ARX only marks suppressed records and keeps their other values. They are left out here. */
    static Table withoutSuppressedRecords(List<String> header, DataHandle output) {
        List<String[]> rows = new ArrayList<>();
        for (int row = 0; row < output.getNumRows(); row++) {
            if (!output.isSuppressed(row)) {
                String[] values = new String[header.size()];
                for (int column = 0; column < values.length; column++) {
                    values[column] = output.getValue(row, column);
                }
                rows.add(values);
            }
        }
        return new Table(header, rows);
    }

    private static Map<String, Object> summarize(Requirement requirement, int originalRecords, ReleaseCheck check) {
        int suppressedRecords = originalRecords - check.records();
        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("scenario", requirement.scenario());
        summary.put("configuration", requirement.configuration());
        summary.put("risk_metric", requirement.riskMetric());
        summary.put("required_risk_threshold", requirement.riskThreshold());
        summary.put("required_min_class_size", requirement.minClassSize());
        summary.put("achieved_average_risk", check.averageRisk());
        summary.put("achieved_maximum_risk", check.maximumRisk());
        summary.put("achieved_min_class_size", check.smallestClass());
        summary.put("average_class_size", (double) check.records() / check.classes());
        summary.put("max_class_size", check.largestClass());
        summary.put("equivalence_classes", check.classes());
        summary.put("original_records", originalRecords);
        summary.put("retained_records", check.records());
        summary.put("suppressed_records", suppressedRecords);
        summary.put("retained_percent", 100d * check.records() / originalRecords);
        summary.put("suppressed_percent", 100d * suppressedRecords / originalRecords);
        summary.put("unique_records", check.uniqueRecords());
        summary.put("unique_percent", 100d * check.uniqueRecords() / check.records());
        return summary;
    }

    private static void print(Requirement requirement, Map<String, Object> summary) {
        System.out.printf(Locale.ROOT, """

                %s, %s
                  Required: %s risk of at most %.2f%%, at least %d records per class
                  Achieved: average risk %.2f%%, maximum risk %.2f%%, at least %d records per class
                  Records:  %d of %d retained (%.2f%%)
                  Levels:   age %s, sex %s, date of diagnosis %s
                  Check:    %s
                """,
                requirement.scenarioName(), requirement.configurationName(),
                requirement.riskMetric().toLowerCase(Locale.ROOT), 100 * requirement.riskThreshold(),
                requirement.minClassSize(),
                100 * (double) summary.get("achieved_average_risk"),
                100 * (double) summary.get("achieved_maximum_risk"), summary.get("achieved_min_class_size"),
                summary.get("retained_records"), summary.get("original_records"), summary.get("retained_percent"),
                summary.get("age_level"), summary.get("sex_level"), summary.get("diagnosis_date_level"),
                summary.get("verification"));
    }

    /** Writes one line per result. All results have the same columns. */
    static void writeResults(List<Map<String, Object>> results, Path file) throws IOException {
        List<String[]> rows = results.stream()
                .map(result -> result.values().stream().map(String::valueOf).toArray(String[]::new)).toList();
        new Table(List.copyOf(results.get(0).keySet()), rows).write(file, ",");
    }

    private static double secondsSince(long start) {
        return (System.nanoTime() - start) / 1e9;
    }
}
