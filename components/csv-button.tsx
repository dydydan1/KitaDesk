"use client";

/** Builds the file in the browser. The byte-order mark makes Excel read ₱ and accents correctly. */
export const CsvButton = ({ csv, filename }: { csv: string; filename: string }) => (
  <button
    type="button"
    className="btn btn-quiet"
    onClick={() => {
      const link = document.createElement("a");
      link.href = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
      link.download = filename;
      link.click();
      URL.revokeObjectURL(link.href);
    }}
  >
    Download CSV
  </button>
);
