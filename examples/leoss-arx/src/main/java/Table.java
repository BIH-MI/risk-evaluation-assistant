import java.io.IOException;
import java.nio.charset.CharacterCodingException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.regex.Pattern;

/** A CSV file with a header line, in UTF-8. The files of this example contain no quoted values. */
record Table(List<String> header, List<String[]> rows) {

    static Table read(Path file, String separator) throws IOException {
        List<String[]> rows = new ArrayList<>();
        try {
            for (String line : Files.readAllLines(file)) {
                rows.add(line.split(Pattern.quote(separator), -1));
            }
        } catch (CharacterCodingException e) {
            throw new IllegalArgumentException(file + " is not encoded in UTF-8.");
        }
        if (rows.isEmpty()) {
            throw new IllegalArgumentException(file + " is empty.");
        }
        List<String> header = List.of(rows.remove(0));
        for (int i = 0; i < rows.size(); i++) {
            if (rows.get(i).length != header.size()) {
                // The message must not contain the line, because it can belong to a patient.
                throw new IllegalArgumentException(
                        file + ", line " + (i + 2) + ": expected " + header.size() + " values.");
            }
        }
        return new Table(header, rows);
    }

    void write(Path file, String separator) throws IOException {
        StringBuilder text = new StringBuilder(String.join(separator, header)).append('\n');
        for (String[] row : rows) {
            text.append(String.join(separator, row)).append('\n');
        }
        Files.writeString(file, text);
    }

    /** Returns a table that contains only the given columns. */
    Table select(List<String> columns) {
        List<String[]> selected = new ArrayList<>();
        for (String[] row : rows) {
            selected.add(columns.stream().map(column -> value(row, column)).toArray(String[]::new));
        }
        return new Table(columns, selected);
    }

    String value(String[] row, String column) {
        int position = header.indexOf(column);
        if (position < 0) {
            throw new IllegalArgumentException("The column " + column + " is missing.");
        }
        return row[position];
    }
}
