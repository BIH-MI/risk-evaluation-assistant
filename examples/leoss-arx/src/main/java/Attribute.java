import java.io.IOException;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;

/**
 * How one column of the input file is treated. The classification comes from the attribute
 * assessment in REA, the role in ARX follows from it.
 *
 * @param removed   true for direct identifiers and excluded columns
 * @param hierarchy name of the generalization hierarchy, only for released quasi-identifiers
 */
record Attribute(String column, boolean removed, String hierarchy) {

    static List<Attribute> readAll(Path file) throws IOException {
        Table table = Table.read(file, ",");
        List<Attribute> attributes = new ArrayList<>();
        for (String[] row : table.rows()) {
            boolean removed = isYes(table, row, "direct_identifier") || isYes(table, row, "excluded");
            boolean quasiIdentifier = !removed && isYes(table, row, "quasi_identifier");
            Attribute attribute = new Attribute(
                    table.value(row, "column"), removed, table.value(row, "hierarchy"));

            // Sensitive columns are INSENSITIVE for ARX: REA only asks for protection against
            // re-identification, and ARX would demand an additional privacy model for them.
            String role = removed ? "IDENTIFYING" : quasiIdentifier ? "QUASI_IDENTIFYING" : "INSENSITIVE";
            if (!table.value(row, "arx_role").equals(role) || attribute.isQuasiIdentifier() != quasiIdentifier) {
                throw new IllegalArgumentException("attributes.csv, " + attribute.column
                        + ": the role and the hierarchy do not match the classification in REA.");
            }
            attributes.add(attribute);
        }
        return attributes;
    }

    boolean isQuasiIdentifier() {
        return !hierarchy.isEmpty();
    }

    private static boolean isYes(Table table, String[] row, String column) {
        return switch (table.value(row, column)) {
            case "yes" -> true;
            case "no" -> false;
            default -> throw new IllegalArgumentException("attributes.csv: " + column + " must be yes or no.");
        };
    }
}
