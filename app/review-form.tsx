"use client";

import { useState, useTransition } from "react";
import { monthName } from "@/lib/months";
import { DIMENSIONS, LABEL, RUBRIC, type Scores } from "@/lib/verify";
import type { Check } from "@/lib/ai";
import type { Review } from "@/lib/db";
import { checkReview, submitReview } from "./actions";

const STATUS = { backed: "Backed up", missing: "Not explained", conflict: "Does not match" };

type Props = { employeeId: string; month: string; saved?: Review; next?: { name: string; href: string } };

export default function ReviewForm({ employeeId, month, saved, next }: Props) {
  const [scores, setScores] = useState<Partial<Scores>>(saved ?? {});
  const [comment, setComment] = useState(saved?.comment ?? "");
  const [check, setCheck] = useState<(Check & { of: string }) | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [checking, startCheck] = useTransition();
  const [saving, startSave] = useTransition();

  const draft = { employeeId, month, scores: scores as Scores, comment };
  const now = JSON.stringify([DIMENSIONS.map((d) => scores[d]), comment.trim()]);
  const ready = DIMENSIONS.every((d) => scores[d]) && comment.trim().length >= 20;
  const fresh = check?.of === now; // an unchanged draft is never sent to the AI twice

  const runCheck = () => startCheck(async () => {
    setMessage(null);
    const r = await checkReview(draft);
    if (r.error !== undefined) setMessage({ ok: false, text: r.error });
    else setCheck({ ...r.data, of: now });
  });
  const save = () => startSave(async () => {
    const r = await submitReview(draft);
    setMessage(r.error !== undefined ? { ok: false, text: r.error } : { ok: true, text: "Review saved." });
  });

  return (
    <form className="review" onSubmit={(e) => { e.preventDefault(); save(); }}>
      {DIMENSIONS.map((d) => (
        <fieldset key={d}>
          <legend>{LABEL[d]}</legend>
          <div className="pick">
            {[1, 2, 3, 4, 5].map((n) => (
              <label key={n}>
                <input type="radio" name={d} value={n} required checked={scores[d] === n}
                  onChange={() => setScores((s) => ({ ...s, [d]: n }))} />
                <span>{n}</span>
              </label>
            ))}
          </div>
          <p className="hint">{scores[d] ? RUBRIC[d][scores[d] - 1] : "1 is lowest, 5 is highest."}</p>
        </fieldset>
      ))}

      <label htmlFor="comment">Comment</label>
      <textarea id="comment" rows={6} required minLength={20} maxLength={2000} value={comment}
        aria-describedby="comment-hint" onChange={(e) => setComment(e.target.value)} />
      <p className="hint" id="comment-hint">Say what happened this month. The employee reads this word for word.</p>

      <div className="actions">
        <button type="button" onClick={runCheck} disabled={!ready || checking || fresh}>
          {checking ? "Checking…" : "Check my review"}
        </button>
        <button className="primary" disabled={!ready || saving}>
          {saving ? "Saving…" : saved ? "Update review" : "Submit review"}
        </button>
      </div>
      <p className="hint">The check is optional. It compares your comment with your scores and with your past reviews. It never changes a score.</p>

      <div role="status">
        {message && (
          <p className={message.ok ? "ok" : "bad"}>
            {message.text} {message.ok && next && <a href={next.href}>Next: {next.name}</a>}
          </p>
        )}
        {check && <CheckResult check={check} stale={!fresh} />}
      </div>
    </form>
  );
}

function CheckResult({ check: { scores, result, precedents }, stale }: { check: Check; stale: boolean }) {
  return (
    <div className={`check${stale ? " stale" : ""}`}>
      <h2>{stale ? "Check of your earlier draft" : "Check of your draft"}</h2>
      {DIMENSIONS.map((d) => {
        const f = result[d];
        const past = precedents.find((p) => p.id === f.precedent_id);
        return (
          <div key={d} className={`finding ${f.status}`}>
            <h3>{LABEL[d]} <span>{STATUS[f.status]}</span></h3>
            {f.status === "missing" && <p>Your comment gives no clear fact for this score.</p>}
            {f.status === "conflict" && <p>You gave {scores[d]}, which means: {RUBRIC[d][scores[d] - 1]} But you wrote:</p>}
            {f.quote && <blockquote>{f.quote}</blockquote>}
            {past && (
              <details>
                <summary>You gave {past.name} {past[d]} for {monthName(past.month)}</summary>
                <p>{past.comment}</p>
              </details>
            )}
          </div>
        );
      })}
      {result.last_ask && !result.last_ask_answered && (
        <div className="finding missing">
          <h3>Last month&apos;s request <span>Not mentioned</span></h3>
          <blockquote>{result.last_ask}</blockquote>
        </div>
      )}
      {result.question && <p className="question">{result.question}</p>}
    </div>
  );
}
