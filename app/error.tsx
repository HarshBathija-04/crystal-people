"use client";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="login">
      <h1>The page did not load</h1>
      <p>The database did not answer. Wait a moment and try again.</p>
      <button className="primary" onClick={reset}>Try again</button>
    </main>
  );
}
