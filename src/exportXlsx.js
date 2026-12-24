import writeExcelFile from "write-excel-file/browser";

const header = (value) => ({ value, type: String, fontWeight: "bold" });

const cell = (value) => ({
  value,
  type: String,
  wrap: true,
  alignVertical: "top",
});

// One sheet per language, each with the same columns as the Text Dump table.
export const exportXlsx = (allText, langs) =>
  writeExcelFile(
    langs.map((lang) => ({
      sheet: lang,
      data: [
        [header("Variable"), header("Text")],
        ...Object.entries(allText[lang] || {}).map(([key, text]) => [
          cell(key),
          cell(text),
        ]),
      ],
      columns: [{ width: 45 }, { width: 100 }],
      stickyRowsCount: 1,
    }))
  ).toFile("silksong-text.xlsx");
