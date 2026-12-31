import org.deidentifier.arx.ARXAnonymizer;
import org.deidentifier.arx.ARXConfiguration;
import org.deidentifier.arx.ARXLattice.ARXNode;
import org.deidentifier.arx.ARXResult;
import org.deidentifier.arx.Data;
import org.deidentifier.arx.aggregates.quality.QualityMeasureColumnOriented;

import java.io.IOException;
import java.math.BigDecimal;
import java.math.BigInteger;
import java.math.RoundingMode;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.IntStream;
import java.util.stream.Stream;

/**
 * Shows which alternatives ARX had in the primary runs and what other requirements would lead
 * to. Start it with run_all.sh.
 *
 * <p>For every requirement, the program repeats the search of the primary runs and also runs
 * ARX once for each combination of generalization levels. The search alone is not sufficient,
 * because ARX skips combinations that cannot be the best one. The data, the hierarchies and all
 * other settings are the same as in the primary runs. No releases are written, only aggregate
 * values.</p>
 */
public class SupplementaryAnalysis {

    private static final Path SENSITIVITY = Path.of("configurations", "sensitivity.csv");
    private static final String PRIMARY = "primary";

    /** One requirement. The name is unique, and the analysis tells which question it belongs to. */
    private record Run(String name, String analysis, Requirement requirement) {}

    /** Result of ARX for one combination of levels. The check is null if there is no release. */
    private record Candidate(List<Integer> levels, int requiredSuppression, ReleaseCheck check, String loss) {}

    /** The rows of one run in the two result files. */
    private record RunResult(Map<String, Object> run, List<Map<String, Object>> candidates) {}

    private final Table data;
    private final List<Attribute> attributes;
    private final List<Attribute> quasiIdentifiers;

    private SupplementaryAnalysis(Table data, List<Attribute> attributes) {
        this.data = data;
        this.attributes = attributes;
        this.quasiIdentifiers = attributes.stream().filter(Attribute::isQuasiIdentifier).toList();
    }

    public static void main(String[] args) throws IOException {
        try {
            List<Attribute> attributes = Attribute.readAll(LeossAnonymization.ATTRIBUTES);
            Table input = Table.read(Path.of(args[0]), LeossAnonymization.DATA_SEPARATOR);
            new SupplementaryAnalysis(LeossAnonymization.prepare(input, attributes), attributes).run();
        } catch (IllegalArgumentException | IllegalStateException e) {
            System.err.println("Error: " + e.getMessage());
            System.exit(1);
        }
    }

    private void run() throws IOException {
        List<Run> runs = new ArrayList<>();
        for (Requirement requirement : Requirement.readAll(LeossAnonymization.REQUIREMENTS)) {
            runs.add(new Run(requirement.scenario() + "_" + requirement.configuration(), PRIMARY, requirement));
        }
        runs.addAll(readSensitivity());
        List<List<Integer>> combinations = combinationsOfLevels();

        // The runs do not depend on each other. The results keep the order of the runs.
        List<RunResult> results = runs.parallelStream().map(run -> analyze(run, combinations)).toList();

        Path folder = LeossAnonymization.RESULTS;
        List<Map<String, Object>> candidates = results.stream().flatMap(result -> result.candidates().stream()).toList();
        LeossAnonymization.writeResults(results.stream().map(RunResult::run).toList(), folder.resolve("runs.csv"));
        LeossAnonymization.writeResults(candidates, folder.resolve("candidates.csv"));
        LeossAnonymization.writeResults(List.of(settings(combinations.size())), folder.resolve("settings.csv"));
        System.out.printf("%d runs with %d combinations of levels each: %d evaluations%n",
                runs.size(), combinations.size(), candidates.size());
    }

    private RunResult analyze(Run run, List<List<Integer>> combinations) {
        ARXResult search = anonymize(LeossAnonymization.toArxData(data, attributes),
                LeossAnonymization.configure(run.requirement()));
        if (!search.getLattice().getVirtualSize().equals(BigInteger.valueOf(combinations.size()))) {
            throw new IllegalStateException("ARX uses another number of combinations of levels.");
        }
        List<Candidate> candidates = combinations.stream().map(levels -> evaluate(run.requirement(), levels)).toList();
        List<Integer> selected = selectedLevels(search, candidates);
        return new RunResult(describe(run, search, !selected.isEmpty()), candidates.stream()
                .map(candidate -> describe(run, candidate, candidate.levels().equals(selected))).toList());
    }

    private static List<Run> readSensitivity() throws IOException {
        Table table = Table.read(SENSITIVITY, ",");
        List<Run> runs = new ArrayList<>();
        for (String[] row : table.rows()) {
            String analysis = table.value(row, "analysis");
            long number = runs.stream().filter(run -> run.analysis().equals(analysis)).count() + 1;
            String metric = table.value(row, "risk_metric");

            // A limit can be a fraction. The decimal number 0.3333 would lead to a class size of 4
            // and not to the class size of 3 that belongs to 1/3.
            String[] limit = table.value(row, "risk_limit").split("/");
            BigDecimal numerator = new BigDecimal(limit[0]);
            BigDecimal denominator = limit.length == 2 ? new BigDecimal(limit[1]) : BigDecimal.ONE;

            // As in REA, a limit for the maximum risk determines the class size k = ceil(1 / limit).
            // The average risk has a separate class size. A size of 1 means that there is no minimum.
            int minClassSize = metric.equals(Requirement.MAXIMUM)
                    ? denominator.divide(numerator, 0, RoundingMode.CEILING).intValueExact()
                    : Integer.parseInt(table.value(row, "min_class_size"));
            runs.add(new Run(analysis + "_" + number, analysis, new Requirement(analysis, analysis, "", "", metric,
                    numerator.doubleValue() / denominator.doubleValue(), minClassSize)));
        }
        return runs;
    }

    /** Returns every combination that contains one level per quasi-identifier. */
    private List<List<Integer>> combinationsOfLevels() {
        List<List<Integer>> combinations = List.of(List.of());
        for (Attribute attribute : quasiIdentifiers) {
            int levels = Hierarchies.LEVELS.get(attribute.hierarchy()).size();
            combinations = combinations.stream().flatMap(start -> IntStream.range(0, levels)
                    .mapToObj(level -> Stream.concat(start.stream(), Stream.of(level)).toList())).toList();
        }
        return combinations;
    }

    /** Lets ARX apply one combination of levels under the conditions of the primary runs. */
    private Candidate evaluate(Requirement requirement, List<Integer> levels) {
        ARXResult result = apply(requirement, levels, LeossAnonymization.SUPPRESSION_LIMIT);
        ReleaseCheck check = check(requirement, result);
        if (check == null) {
            // Without a suppression limit, ARX shows how many records it would have to suppress.
            check = check(requirement, apply(requirement, levels, 1));
            return new Candidate(levels, data.rows().size() - (check == null ? 0 : check.records()), null, "");
        }
        return new Candidate(levels, data.rows().size() - check.records(), check,
                String.valueOf(result.getGlobalOptimum().getHighestScore()));
    }

    private ARXResult apply(Requirement requirement, List<Integer> levels, double suppressionLimit) {
        Data arxData = LeossAnonymization.toArxData(data, attributes);
        for (int i = 0; i < levels.size(); i++) {
            String column = quasiIdentifiers.get(i).column();
            arxData.getDefinition().setMinimumGeneralization(column, levels.get(i));
            arxData.getDefinition().setMaximumGeneralization(column, levels.get(i));
        }
        ARXConfiguration configuration = LeossAnonymization.configure(requirement);
        configuration.setSuppressionLimit(suppressionLimit);
        return anonymize(arxData, configuration);
    }

    private static ARXResult anonymize(Data arxData, ARXConfiguration configuration) {
        try {
            return new ARXAnonymizer().anonymize(arxData, configuration);
        } catch (IOException e) {
            throw new IllegalStateException(e.getMessage());
        }
    }

    /**
     * Calculates the risks without ARX, or returns null if there is no release. This includes the
     * combination without any quasi-identifier: ARX accepts it, but marks all records as suppressed.
     */
    private ReleaseCheck check(Requirement requirement, ARXResult result) {
        if (!result.isResultAvailable()) {
            return null;
        }
        Table release = LeossAnonymization.withoutSuppressedRecords(data.header(), result.getOutput(false));
        if (release.rows().isEmpty()) {
            return null;
        }
        ReleaseCheck check = ReleaseCheck.of(release, attributes, requirement);
        if (!check.passed()) {
            throw new IllegalStateException("A release of ARX does not meet its requirement: " + check.problems());
        }
        return check;
    }

    /**
     * Returns the levels that the search has selected, after comparing them with the evaluation. There
     * are none if no combination is feasible, even if ARX offers the one without any quasi-identifier.
     */
    private List<Integer> selectedLevels(ARXResult search, List<Candidate> candidates) {
        if (candidates.stream().allMatch(candidate -> candidate.check() == null)) {
            return List.of();
        }
        ARXNode optimum = search.getGlobalOptimum();
        List<Integer> levels = quasiIdentifiers.stream()
                .map(attribute -> optimum.getGeneralization(attribute.column())).toList();
        String loss = String.valueOf(optimum.getHighestScore());
        if (candidates.stream().noneMatch(c -> c.levels().equals(levels) && c.loss().equals(loss))) {
            throw new IllegalStateException("The search and the evaluation of all combinations differ.");
        }
        return levels;
    }

    private Map<String, Object> describe(Run run, ARXResult search, boolean solved) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("run", run.name());
        row.put("analysis", run.analysis());
        row.put("risk_metric", run.requirement().riskMetric());
        row.put("risk_limit", run.requirement().riskThreshold());
        row.put("required_min_class_size", run.requirement().minClassSize());
        row.put("combinations_checked_by_search", search.getProcessStatistics().getTransformationsChecked());

        // ARX calls the value that it minimizes a score and advises against using scores as a measure
        // of data quality. The loss of each attribute comes from its separate quality statistics and
        // shows that the score is the loss of the data in this example.
        QualityMeasureColumnOriented granularity = solved
                ? search.getOutput(false).getStatistics().getQualityStatistics().getGranularity() : null;
        for (Attribute attribute : quasiIdentifiers) {
            row.put(attribute.hierarchy() + "_loss",
                    granularity == null ? "" : 1 - granularity.getValue(attribute.column()));
        }
        return row;
    }

    private Map<String, Object> describe(Run run, Candidate candidate, boolean selected) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("run", run.name());
        for (int i = 0; i < quasiIdentifiers.size(); i++) {
            String hierarchy = quasiIdentifiers.get(i).hierarchy();
            row.put(hierarchy + "_level", Hierarchies.LEVELS.get(hierarchy).get(candidate.levels().get(i)));
        }
        ReleaseCheck check = candidate.check();
        boolean feasible = check != null;
        row.put("feasible", feasible ? "yes" : "no");
        row.put("selected", selected ? "yes" : "no");
        row.put("required_suppressed_records", candidate.requiredSuppression());

        // Combinations without a release have no risk and no loss.
        row.put("retained_records", feasible ? check.records() : "");
        row.put("equivalence_classes", feasible ? check.classes() : "");
        row.put("min_class_size", feasible ? check.smallestClass() : "");
        row.put("average_risk", feasible ? check.averageRisk() : "");
        row.put("maximum_risk", feasible ? check.maximumRisk() : "");
        row.put("information_loss", candidate.loss());
        // Shows which evaluations lead to the same release.
        row.put("release_checksum", feasible ? check.checksum() : "");
        return row;
    }

    /** The report takes the settings from here, so that they are not repeated in the R scripts. */
    private static Map<String, Object> settings(int combinations) {
        Map<String, Object> settings = new LinkedHashMap<>();
        settings.put("java_version", System.getProperty("java.version"));
        settings.put("arx_version", ARXAnonymizer.VERSION);
        settings.put("suppression_limit", LeossAnonymization.SUPPRESSION_LIMIT);
        settings.put("generalization_suppression_factor", LeossAnonymization.EQUAL_WEIGHTS);
        settings.put("combinations_of_levels", combinations);
        return settings;
    }
}
