"use client";

import { useState } from "react";

export function CopyButton({ text, label }: { text: string; label: string }) {
  const [status, setStatus] = useState("");
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        className="btn btn-quiet"
        onClick={() =>
          navigator.clipboard.writeText(text).then(
            () => setStatus("Copied."),
            () => setStatus("Couldn't copy. Select the text and copy it."),
          )
        }
      >
        Copy {label}
      </button>
      <p role="status" className="text-sm font-medium">{status}</p>
    </div>
  );
}
