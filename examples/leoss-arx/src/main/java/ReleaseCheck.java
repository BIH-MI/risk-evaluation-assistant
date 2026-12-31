import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Collections;
import java.util.HashMap;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * Risks of a released file, calculated without ARX and compared with the requirement of REA.
 *
 * <p>Risk model: every person has exactly one record, and an attacker knows the
 * quasi-identifiers of a person in the data. Records with the same quasi-identifiers form a
 * class and cannot be told apart, so each of them has the risk 1 / class size. The mean over
 * all N records is J / N, where J is the number of classes. ARX uses the same definitions.</p>
 *
 * @param checksum identifies the released records, see {@link #checksum(Table)}
 * @param problems requirements that the release does not meet
 */
record ReleaseCheck(int records, int classes, int smallestClass, int largestClass, int uniqueRecords,
                    String checksum, List<String> problems) {

    static ReleaseCheck of(Table release, List<Attribute> attributes, Requirement requirement) {
        List<String> quasiIdentifiers = attributes.stream()
                .filter(Attribute::isQuasiIdentifier).map(Attribute::column).toList();
        List<String> removedColumns = attributes.stream()
                .filter(Attribute::removed).map(Attribute::column).toList();

        Map<List<String>, Integer> classSizes = new HashMap<>();
        for (String[] row : release.rows()) {
            List<String> key = quasiIdentifiers.stream().map(column -> release.value(row, column)).toList();
            classSizes.merge(key, 1, Integer::sum);
        }
        if (classSizes.isEmpty()) {
            // For ARX, a release without any record would meet every requirement.
            return new ReleaseCheck(0, 0, 0, 0, 0, "", List.of("the release is empty"));
        }
        Collection<Integer> sizes = classSizes.values();
        ReleaseCheck check = new ReleaseCheck(release.rows().size(), sizes.size(), Collections.min(sizes),
                Collections.max(sizes), Collections.frequency(sizes, 1), checksum(release), new ArrayList<>());

        boolean average = requirement.riskMetric().equals(Requirement.AVERAGE);
        check.require((average ? check.averageRisk() : check.maximumRisk()) <= requirement.riskThreshold(),
                "the " + (average ? "average" : "maximum") + " risk is too high");
        check.require(check.smallestClass >= requirement.minClassSize(), "a class is too small");
        check.require(Collections.disjoint(release.header(), removedColumns), "a direct identifier is included");
        // ARX removes all quasi-identifiers of a suppressed record.
        check.require(!classSizes.containsKey(Collections.nCopies(quasiIdentifiers.size(), Hierarchies.REMOVED)),
                "records without any quasi-identifier are included");
        return check;
    }

    /**
     * Two releases with the same checksum contain the same records. The order of the records does
     * not matter, but how often each of them occurs. The R scripts use the same format.
     */
    private static String checksum(Table release) {
        String records = release.rows().stream()
                .map(row -> String.join("|", row)).sorted().collect(Collectors.joining("\n"));
        try {
            MessageDigest sha256 = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(sha256.digest(records.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e); // Every Java version contains SHA-256.
        }
    }

    double averageRisk() {
        return (double) classes / records;
    }

    double maximumRisk() {
        return 1d / smallestClass;
    }

    boolean passed() {
        return problems.isEmpty();
    }

    private void require(boolean condition, String problem) {
        if (!condition) {
            problems.add(problem);
        }
    }
}
