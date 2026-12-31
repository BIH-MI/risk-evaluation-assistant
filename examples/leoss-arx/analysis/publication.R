# Word documents with editable tables, and the folder output/publication with candidates for the figures
# and tables of an article.
#
# A Word document is a ZIP archive with XML files. The XML is written here, because Pandoc cannot set the
# page format and the widths of the columns without a template file.

PUBLICATION <- "output/publication"

# A4 page. Word measures lengths in twentieths of a point.
LONG_SIDE <- 16838
SHORT_SIDE <- 11906
MARGIN <- 1000

# ---- Word documents ------------------------------------------------------------------------------

# The argument "bold" makes a first part of the text bold. "keep" prevents a page break after the paragraph.
word_paragraph <- function(text, bold = "", size = TEXT_SIZE, align = "left", space = c(20, 20), keep = FALSE,
                           new_page = FALSE) {
  run <- function(text, format) {
    sprintf(paste0('<w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/>%s<w:sz w:val="%d"/></w:rPr>',
                   '<w:t xml:space="preserve">%s</w:t></w:r>'), format, 2 * size, htmltools::htmlEscape(text))
  }
  sprintf('<w:p><w:pPr>%s%s<w:spacing w:before="%d" w:after="%d"/><w:jc w:val="%s"/></w:pPr>%s%s</w:p>',
          if (keep) "<w:keepNext/>" else "", if (new_page) "<w:pageBreakBefore/>" else "", space[1], space[2], align,
          run(bold, "<w:b/>"), run(text, ""))
}

# The width of a column depends on its longest text. A text with more than 30 characters is broken into
# several lines, but its words are not divided. The bold name of a column needs more space for each
# character and is broken into about two lines.
column_widths <- function(data) {
  longest_word <- function(text) max(nchar(unlist(strsplit(text, " "))))
  characters <- mapply(function(name, text) {
    max(1.15 * longest_word(name), 1.15 * nchar(name) / 2, longest_word(text), min(30, max(nchar(text)))) + 3
  }, names(data), data)
  round(characters / sum(characters) * min(LONG_SIDE - 2 * MARGIN, 105 * sum(characters)))
}

word_table <- function(data, widths) {
  align <- column_alignment(data)
  cell <- '<w:tc><w:tcPr><w:tcW w:w="%d" w:type="dxa"/>%s</w:tcPr>%s</w:tc>'
  # The header is repeated on each page, and no row is divided between two pages.
  row <- function(cells, header = "") {
    paste0("<w:tr><w:trPr><w:cantSplit/>", header, "</w:trPr>", paste(cells, collapse = ""), "</w:tr>")
  }
  header_format <- '<w:tcBorders><w:bottom w:val="single" w:sz="6"/></w:tcBorders><w:vAlign w:val="bottom"/>'
  header <- sprintf(cell, widths, header_format,
                    mapply(word_paragraph, "", bold = names(data), align = align, keep = TRUE))
  rows <- apply(data, 1, function(values) {
    row(sprintf(cell, widths, "", mapply(word_paragraph, values, align = align, keep = TRUE)))
  })
  paste0('<w:tbl><w:tblPr><w:tblW w:w="', sum(widths), '" w:type="dxa"/><w:tblBorders><w:top w:val="single" w:sz="6"/>',
         '<w:bottom w:val="single" w:sz="6"/><w:insideH w:val="single" w:sz="2" w:color="BFBFBF"/></w:tblBorders>',
         '<w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid>', paste0('<w:gridCol w:w="', widths, '"/>', collapse = ""),
         "</w:tblGrid>", row(header, "<w:tblHeader/>"), paste(rows, collapse = ""), "</w:tbl>")
}

# The title is above the table and the note below it. Every table starts on a new page. All parts of a
# table have the same columns with the same widths.
word_table_with_caption <- function(table, label, first = TRUE) {
  parts <- table_parts(table$data)
  widths <- column_widths(do.call(rbind, parts))
  content <- vapply(seq_along(parts), function(i) {
    paste0(if (length(parts) > 1) word_paragraph("", bold = names(parts)[i], space = c(200, 60), keep = TRUE),
           word_table(parts[[i]], widths))
  }, character(1))
  paste0(word_paragraph(paste0(" ", table$title, "."), bold = paste0(label, "."), size = 10, space = c(0, 120),
                        keep = TRUE, new_page = !first),
         paste(content, collapse = ""), word_paragraph(table$note, space = c(100, 0)))
}

write_word <- function(content, file, width = LONG_SIDE, height = SHORT_SIDE) {
  folder <- tempfile("word")
  dir.create(file.path(folder, "word"), recursive = TRUE)
  dir.create(file.path(folder, "_rels"))
  schemas <- "http://schemas.openxmlformats.org"
  parts <- c(
    "[Content_Types].xml" = paste0(
      '<Types xmlns="', schemas, '/package/2006/content-types">',
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>',
      '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.',
      'wordprocessingml.document.main+xml"/></Types>'),
    "_rels/.rels" = paste0(
      '<Relationships xmlns="', schemas, '/package/2006/relationships"><Relationship Id="rId1" Type="', schemas,
      '/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'),
    "word/document.xml" = paste0(
      '<w:document xmlns:w="', schemas, '/wordprocessingml/2006/main"><w:body>', paste(content, collapse = ""),
      sprintf('<w:sectPr><w:pgSz w:w="%d" w:h="%d" w:orient="%s"/>', width, height,
              if (width > height) "landscape" else "portrait"),
      sprintf('<w:pgMar w:top="%1$d" w:right="%1$d" w:bottom="%1$d" w:left="%1$d" ', MARGIN),
      'w:header="500" w:footer="500" w:gutter="0"/></w:sectPr></w:body></w:document>'))
  for (name in names(parts)) {
    writeLines(enc2utf8(paste0('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', parts[[name]])),
               file.path(folder, name), useBytes = TRUE)
  }
  # The program jar is part of the Java Development Kit and creates ZIP archives.
  file.create(file)
  status <- system2("jar", c("--create", "--no-manifest", "--file", shQuote(normalizePath(file)),
                             paste("-C", shQuote(folder), shQuote(names(parts)))))
  if (status != 0) stop("The Word document could not be created: ", file)
}

# Creates one document with all tables of the report.
save_word_tables <- function(tables) {
  content <- mapply(word_table_with_caption, tables, paste("Table", seq_along(tables)), seq_along(tables) == 1)
  write_word(content, file.path(TABLES, "tables.docx"))
}

# ---- Candidates for an article -------------------------------------------------------------------

# Copies the figures and writes each table as a separate document. The names of the files show the
# number in the report. The final numbers depend on the article.
save_publication <- function(figures, tables, main_figures, main_tables) {
  folder <- function(...) {
    path <- file.path(PUBLICATION, ...)
    dir.create(path, recursive = TRUE, showWarnings = FALSE)
    path
  }
  part <- function(name, main) if (name %in% main) "main" else "supplementary"
  for (name in names(figures)) {
    file.copy(file.path(FIGURES, paste0(name, c(".tif", ".pdf"))), folder(part(name, main_figures), "figures"),
              overwrite = TRUE)
  }
  for (name in names(tables)) {
    target <- file.path(folder(part(name, main_tables), "tables"), name)
    write_word(word_table_with_caption(tables[[name]], label_of(name)), paste0(target, ".docx"))
    write.csv(tables[[name]]$data, paste0(target, ".csv"), row.names = FALSE)
  }
  captions <- function(title, names) {
    legends <- vapply(sort(names), function(name) {
      figure <- figures[[name]]
      word_paragraph(paste0(" ", figure$legend), bold = paste0(label_of(name), ". ", figure$title, "."), size = 11,
                     space = c(0, 240))
    }, character(1))
    c(word_paragraph("", bold = title, size = 13, space = c(120, 160), keep = TRUE), legends)
  }
  write_word(c(captions("Main manuscript", main_figures),
               captions("Supplementary material", setdiff(names(figures), main_figures))),
             file.path(folder("captions"), "figure_captions.docx"), SHORT_SIDE, LONG_SIDE)
}

# Creates a label such as "Figure 5" or "Figures 2 and 3" from the name of a file.
label_of <- function(name) {
  words <- strsplit(name, "_")[[1]]
  numbers <- grep("^[0-9]+$", words, value = TRUE)
  paste0(tools::toTitleCase(words[1]), if (length(numbers) > 1) "s", " ", paste(numbers, collapse = " and "))
}
