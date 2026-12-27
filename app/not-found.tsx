import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-xl space-y-4 px-5 py-16">
      <h1>Page not found</h1>
      <p className="text-muted">It may have been removed or unpublished, or the link has a typo.</p>
      <Link href="/" className="btn btn-solid">Go to the homepage</Link>
    </main>
  );
}
