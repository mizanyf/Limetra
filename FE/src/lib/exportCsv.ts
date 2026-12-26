export function exportToCsv({
  filename,
  headers,
  rows,
}: {
  filename: string;
  headers: string[];
  rows: (string | number | boolean | null | undefined)[][];
}) {
  const escape = (val: string | number | boolean | null | undefined) => {
    const raw = String(val ?? "");
    const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
    return `"${safe.replace(/"/g, '""')}"`;
  };
  const headerRow = headers.map(escape).join(",");
  const bodyRows = rows
    .map((row) => row.map(escape).join(","))
    .join("\n");
  const csv = [headerRow, ...bodyRows].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
