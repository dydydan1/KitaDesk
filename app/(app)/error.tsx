"use client";

export default function AppError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="space-y-4">
      <h1>This page didn&apos;t load</h1>
      <p className="text-muted">Your data is safe. Check your connection, then try again.</p>
      <button onClick={reset} className="btn btn-solid">Try again</button>
    </div>
  );
}
