import java.time.DateTimeException;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.time.format.ResolverStyle;
import java.util.List;
import java.util.Map;

/**
 * Generalization levels of the quasi-identifiers.
 *
 * <p>Level 0 keeps the original value and the last level removes it. Every group is completely
 * contained in one group of the next level.</p>
 */
final class Hierarchies {

    /** What ARX writes instead of a removed value. */
    static final String REMOVED = "*";

    /** Meaning of the levels, from level 0 upwards. */
    static final Map<String, List<String>> LEVELS = Map.of(
            "age", List.of("exact", "5 years", "10 years", "20 years", "40 years", "removed"),
            "sex", List.of("exact", "removed"),
            "diagnosis_date", List.of("day", "month", "quarter", "half-year", "year", "removed"));

    private static final int[] AGE_GROUP_WIDTHS = {5, 10, 20, 40};

    // Dates look like 7.4.2020. Impossible dates such as 31.2.2020 are refused.
    private static final DateTimeFormatter DATE_FORMAT =
            DateTimeFormatter.ofPattern("d.M.uuuu").withResolverStyle(ResolverStyle.STRICT);

    private Hierarchies() {}

    /** Returns the value on all levels of a hierarchy. */
    static String[] generalize(String hierarchy, String value) {
        try {
            return switch (hierarchy) {
                case "age" -> generalizeAge(value);
                case "sex" -> new String[]{value, REMOVED};
                case "diagnosis_date" -> generalizeDate(value);
                default -> throw new IllegalArgumentException("Unknown hierarchy: " + hierarchy);
            };
        } catch (NumberFormatException | DateTimeException e) {
            // The value itself is not shown, because it belongs to a patient.
            throw new IllegalArgumentException("The input contains a value that does not fit the hierarchy "
                    + hierarchy + ". Ages are whole years and dates look like 7.4.2020.");
        }
    }

    private static String[] generalizeAge(String value) {
        int age = Integer.parseInt(value);
        if (age < 0) {
            throw new NumberFormatException("negative age");
        }
        String[] levels = new String[AGE_GROUP_WIDTHS.length + 2];
        levels[0] = value;
        for (int i = 0; i < AGE_GROUP_WIDTHS.length; i++) {
            int width = AGE_GROUP_WIDTHS[i];
            int start = age / width * width;
            levels[i + 1] = start + "-" + (start + width - 1);
        }
        levels[levels.length - 1] = REMOVED;
        return levels;
    }

    private static String[] generalizeDate(String value) {
        LocalDate date = LocalDate.parse(value, DATE_FORMAT);
        int year = date.getYear();
        int month = date.getMonthValue();
        return new String[]{
                value,
                year + (month < 10 ? "-0" : "-") + month,
                year + "-Q" + ((month - 1) / 3 + 1),
                year + "-H" + ((month - 1) / 6 + 1),
                String.valueOf(year),
                REMOVED};
    }
}
