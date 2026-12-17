"use client";

import { useState, useTransition } from "react";
import { monthName } from "@/lib/months";
import type { Answer } from "@/lib/ai";
import { askQuestion } from "./actions";

const EXAMPLES = ["What should I work on next?", "Why did my scores change?", "What did I do well?"];

export default function Ask({ months }: { months: { id: number; month: string }[] }) {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [error, setError] = useState("");
  const [busy, start] = useTransition();

  const send = (q: string) => start(async () => {
    setQuestion(q);
    setError("");
    const r = await askQuestion(q);
    if (r.error !== undefined) setError(r.error);
    setAnswer(r.data ?? null);
  });

  return (
    <section className="ask">
      <form onSubmit={(e) => { e.preventDefault(); send(question); }}>
        <label htmlFor="q">Ask about your reviews</label>
        <div className="row">
          <input id="q" value={question} onChange={(e) => setQuestion(e.target.value)} required minLength={5} maxLength={300} />
          <button className="primary" disabled={busy}>{busy ? "Reading…" : "Ask"}</button>
        </div>
      </form>
      <p className="examples">
        {EXAMPLES.map((e) => <button key={e} className="link" disabled={busy} onClick={() => send(e)}>{e}</button>)}
      </p>
      <div role="status">
        {error && <p className="bad">{error}</p>}
        {answer && (
          <div className="answer">
            <p>{answer.answer}</p>
            {answer.found && answer.review_ids.length > 0 && (
              <p className="from">From {months.filter((m) => answer.review_ids.includes(m.id)).map((m) => (
                <a key={m.id} href={`#review-${m.id}`}>{monthName(m.month)}</a>
              ))}</p>
            )}
            <p className="hint">AI wrote this from your reviews only. Your manager does not see your question.</p>
          </div>
        )}
      </div>
    </section>
  );
}
