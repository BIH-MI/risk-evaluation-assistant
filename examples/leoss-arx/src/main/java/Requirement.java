import java.io.IOException;
import java.math.BigDecimal;
import java.math.MathContext;
import java.math.RoundingMode;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * What REA requires for one release scenario under one risk configuration.
 *
 * <p>The values were copied from REA by hand. They are checked with the rules of REA, so that a
 * typing error in requirements.csv is noticed before any data are released.</p>
 *
 * @param riskMetric   AVERAGE limits the mean risk of all records, MAXIMUM the risk of every record
 * @param minClassSize smallest number of records that share the same quasi-identifiers (k)
 */
record Requirement(String scenario, String scenarioName, String configuration, String configurationName,
                   String riskMetric, double riskThreshold, int minClassSize) {

    static final String AVERAGE = "AVERAGE";
    static final String MAXIMUM = "MAXIMUM";

    // Allows thresholds with endless digits, such as 0.05 / 0.15.
    private static final BigDecimal TOLERANCE = new BigDecimal("1e-9");

    static List<Requirement> readAll(Path file) throws IOException {
        Table table = Table.read(file, ",");
        List<Requirement> requirements = new ArrayList<>();
        Set<String> names = new HashSet<>();
        for (String[] row : table.rows()) {
            String name = table.value(row, "scenario") + " / " + table.value(row, "configuration");
            try {
                require(names.add(name), "the combination occurs twice");
                requirements.add(parse(table, row));
            } catch (IllegalArgumentException e) {
                throw new IllegalArgumentException(file + ", " + name + ": " + e.getMessage());
            }
        }
        if (requirements.isEmpty()) {
            throw new IllegalArgumentException(file + " contains no requirements.");
        }
        return requirements;
    }

    private static Requirement parse(Table table, String[] row) {
        for (String column : table.header()) {
            require(!table.value(row, column).isBlank(), column + " is empty");
        }
        String releaseModel = table.value(row, "release_model");
        BigDecimal overallRisk = probability(table, row, "overall_risk");
        BigDecimal attackProbability = probability(table, row, "attack_probability");
        BigDecimal riskThreshold = probability(table, row, "risk_threshold");
        String riskMetric = table.value(row, "risk_metric");
        require(table.value(row, "min_class_size").matches("[1-9]\\d{0,8}"),
                "min_class_size must be a positive whole number");
        int minClassSize = Integer.parseInt(table.value(row, "min_class_size"));

        BigDecimal expected = overallRisk.divide(attackProbability, MathContext.DECIMAL128).min(BigDecimal.ONE);
        require(expected.subtract(riskThreshold).abs().compareTo(TOLERANCE) <= 0,
                "risk_threshold must be min(1, overall_risk / attack_probability)");

        switch (releaseModel) {
            case "NON_PUBLIC" -> require(riskMetric.equals(AVERAGE), "a non-public release needs the metric AVERAGE");
            case "PUBLIC" -> {
                require(riskMetric.equals(MAXIMUM), "a public release needs the metric MAXIMUM");
                require(attackProbability.compareTo(BigDecimal.ONE) == 0,
                        "a public release needs the attack probability 1");
                // The risk of a record is 1 / class size. This is the smallest size within the threshold.
                int k = BigDecimal.ONE.divide(riskThreshold, 0, RoundingMode.CEILING).intValueExact();
                require(minClassSize == k, "min_class_size must be " + k + " for this risk_threshold");
            }
            default -> throw new IllegalArgumentException("release_model must be NON_PUBLIC or PUBLIC");
        }
        return new Requirement(
                table.value(row, "scenario"), table.value(row, "scenario_name"),
                table.value(row, "configuration"), table.value(row, "configuration_name"),
                riskMetric, riskThreshold.doubleValue(), minClassSize);
    }

    private static BigDecimal probability(Table table, String[] row, String column) {
        String text = table.value(row, column);
        // Text that is not a decimal number is refused with the same message as 0.
        BigDecimal value = text.matches("\\d+(\\.\\d+)?") ? new BigDecimal(text) : BigDecimal.ZERO;
        require(value.signum() > 0 && value.compareTo(BigDecimal.ONE) <= 0,
                column + " must be a number greater than 0 and at most 1");
        return value;
    }

    private static void require(boolean condition, String message) {
        if (!condition) {
            throw new IllegalArgumentException(message);
        }
    }
}
