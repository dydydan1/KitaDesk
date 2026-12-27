"use client";

/** The browser's print window also offers "Save as PDF", which is the download. */
export const PrintButton = () => (
  <button type="button" onClick={() => window.print()} className="btn btn-main">
    Print or download PDF
  </button>
);
