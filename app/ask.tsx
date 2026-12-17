"use client";

import { useState, useTransition } from "react";
import { monthName } from "@/lib/months";
import type { Answer } from "@/lib/ai";
import BorderGlow from "@/components/react-bits/BorderGlow";
import ShinyText from "@/components/react-bits/ShinyText";
import { askQuestion } from "./actions";
import { Icon } from "./shell";

const EXAMPLES = ["What should I work on next?", "Why did my scores change?", "What did I do well?"];

export default function Ask({ months }: { months: { id: number; month: string }[] }) {
  const [question, setQuestion] = useState("");
  const [asked, setAsked] = useState("");
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [error, setError] = useState("");
  const [busy, start] = useTransition();

  const send = (q: string) => {
    setAsked(q);
    setQuestion("");
    setError("");
    setAnswer(null);
    start(async () => {
      const r = await askQuestion(q);
      if (r.error !== undefined) setError(r.error);
      setAnswer(r.data ?? null);
    });
  };

  return (
    <BorderGlow className="ai" backgroundColor="#ffffff" borderRadius={16} glowColor="215 90 60" colors={["#1f6feb", "#7db4ff", "#0f9d8a"]} glowRadius={24} animated>
      <section className="ask" id="ask">
        <h2><Icon name="spark" /> Ask about your reviews</h2>
        <div role="status" className="talk">
          {asked && <p className="mine-bubble">{asked}</p>}
          {busy && <p><ShinyText text="Reading your reviews…" color="#55637a" shineColor="#9cc6ff" /></p>}
          {error && <p className="bad">{error}</p>}
          {answer && (
            <div className="reply">
              <p>{answer.answer}</p>
              {answer.found && answer.review_ids.length > 0 && (
                <p className="from">From {months.filter((m) => answer.review_ids.includes(m.id)).map((m) => (
                  <a key={m.id} className="chip" href={`#review-${m.id}`}>{monthName(m.month)}</a>
                ))}</p>
              )}
            </div>
          )}
          {!asked && (
            <div className="examples">
              {EXAMPLES.map((e) => <button key={e} className="chip" onClick={() => send(e)}>{e}</button>)}
            </div>
          )}
        </div>
        <form className="row" onSubmit={(e) => { e.preventDefault(); send(question); }}>
          <input aria-label="Your question" placeholder="Type a question" value={question}
            onChange={(e) => setQuestion(e.target.value)} required minLength={5} maxLength={300} />
          <button className="primary" disabled={busy}>Ask</button>
        </form>
        <p className="hint">AI answers from your reviews only. Your manager does not see your questions.</p>
      </section>
    </BorderGlow>
  );
}
