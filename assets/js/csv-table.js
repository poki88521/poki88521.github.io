(() => {
  function parseCsv(text) {
    const source = text.replace(/^\uFEFF/, "");
    const rows = [];
    let row = [];
    let field = "";
    let inQuotes = false;

    for (let index = 0; index < source.length; index += 1) {
      const char = source[index];

      if (inQuotes) {
        if (char === '"') {
          if (source[index + 1] === '"') {
            field += '"';
            index += 1;
          } else {
            inQuotes = false;
          }
        } else {
          field += char;
        }
      } else if (char === '"') {
        inQuotes = true;
      } else if (char === ",") {
        row.push(field);
        field = "";
      } else if (char === "\n" || char === "\r") {
        if (char === "\r" && source[index + 1] === "\n") index += 1;
        row.push(field);
        field = "";
        if (row.some((cell) => cell.trim() !== "")) rows.push(row);
        row = [];
      } else {
        field += char;
      }
    }

    if (field !== "" || row.length > 0) {
      row.push(field);
      if (row.some((cell) => cell.trim() !== "")) rows.push(row);
    }

    if (rows.length === 0) return { headers: [], rows: [] };

    const headers = rows[0].map((header) => header.trim());
    const records = rows.slice(1).map((cells) => {
      const record = {};
      headers.forEach((header, index) => {
        record[header] = (cells[index] ?? "").trim();
      });
      return record;
    });

    return { headers, rows: records };
  }

  function decodeCsv(buffer) {
    const utf8 = new TextDecoder("utf-8").decode(buffer);
    if (!utf8.includes("\uFFFD")) return utf8;

    try {
      const legacy = new TextDecoder("gbk").decode(buffer);
      return legacy.includes("\uFFFD") ? utf8 : legacy;
    } catch {
      return utf8;
    }
  }

  async function loadCsvTable(url) {
    const requestUrl = new URL(url, document.baseURI);
    requestUrl.searchParams.set("_", String(Date.now()));

    const response = await fetch(requestUrl, { cache: "no-store" });
    if (!response.ok) {
      throw new Error(`表格读取失败（HTTP ${response.status}）`);
    }

    return parseCsv(decodeCsv(await response.arrayBuffer()));
  }

  window.loadCsvTable = loadCsvTable;
})();
