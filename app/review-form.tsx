"use client";

import { useEffect, useState, useTransition } from "react";
import { monthName } from "@/lib/months";
import { DIMENSIONS, LABEL, RUBRIC, type Scores } from "@/lib/verify";
import type { Check } from "@/lib/ai";
import type { Review } from "@/lib/db";
import RubberSegment from "@/components/react-bits/RubberSegment";
import StatusMark from "@/components/react-bits/StatusMark";
import { checkReview, submitReview } from "./actions";
import Recorder from "./recorder";

const PEN = { quality: "#2456d6", attendance: "#c2362b", teamwork: "#0b7f66" };
const VERDICT = {
  backed: { text: "Backed up", mark: "done" },
  missing: { text: "Not explained", mark: "pending" },
  conflict: { text: "Does not match", mark: "failed" },
} as const;

type Props = {
  employeeId: string;
  month: string;
  past: Review[]; // before this month, oldest first
  saved?: Review;
  next?: { name: string; href: string };
};

export default function ReviewForm({ employeeId, month, past, saved, next }: Props) {
  const [scores, setScores] = useState<Partial<Scores>>(saved ?? {});
  const [comment, setComment] = useState(saved?.comment ?? "");
  const [check, setCheck] = useState<(Check & { of: string }) | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [picked, setPicked] = useState(past.at(-1)?.id);
  const [checking, startCheck] = useTransition();
  const [saving, startSave] = useTransition();

  const draft = { employeeId, month, scores: scores as Scores, comment };
  const key = (s: Partial<Scores>, c: string) => JSON.stringify([DIMENSIONS.map((d) => s[d]), c.trim()]);
  const now = key(scores, comment);
  const [stored, setStored] = useState(now);
  const ready = DIMENSIONS.every((d) => scores[d]) && comment.trim().length >= 20;
  const fresh = check?.of === now; // an unchanged draft is never sent to the AI twice
  const shown = past.find((r) => r.id === picked);

  // Warn before an unsaved draft is lost to a click on another person.
  const dirty = now !== stored;
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const runCheck = () => startCheck(async () => {
    setMessage(null);
    const r = await checkReview(draft);
    if (r.error !== undefined) setMessage({ ok: false, text: r.error });
    else setCheck({ ...r.data, of: now });
  });
  const save = () => startSave(async () => {
    const r = await submitReview(draft);
    if (r.error === undefined) setStored(now);
    setMessage(r.error !== undefined ? { ok: false, text: r.error } : { ok: true, text: "Review saved." });
  });

  return (
    <div className="desk">
      <aside className="history">
        <Recorder reviews={past} draft={{ month, scores }} picked={picked} onPick={setPicked} />
        {shown ? (
          <div className="said">
            <h2>What you wrote in {monthName(shown.month)}</h2>
            <p>{shown.comment}</p>
          </div>
        ) : <p className="said hint">This is the first review.</p>}
      </aside>

      <form className="review" onSubmit={(e) => { e.preventDefault(); save(); }}>
        {DIMENSIONS.map((d) => (
          <div className={`score ${d}`} key={d}>
            <h2>{LABEL[d]}</h2>
            <RubberSegment items={["1", "2", "3", "4", "5"]} value={scores[d] ? String(scores[d]) : ""} size="lg"
              aria-label={`${LABEL[d]}, from 1 to 5`} trackColor="#dde8e3" textColor="#14213a" thumbColor={PEN[d]}
              activeTextColor="#fff" radius={8} onChange={(v) => setScores((s) => ({ ...s, [d]: Number(v) }))} />
            <p className="hint" aria-live="polite">{scores[d] ? RUBRIC[d][scores[d] - 1] : "1 is lowest, 5 is highest."}</p>
          </div>
        ))}

        <label htmlFor="comment">Comment</label>
        <textarea id="comment" rows={5} required minLength={20} maxLength={2000} value={comment}
          aria-describedby="comment-hint" onChange={(e) => setComment(e.target.value)} />
        <p className="hint" id="comment-hint">Say what happened this month. The employee reads this word for word.</p>

        <div className="actions">
          <button className="primary" disabled={!ready || saving}>
            {saving ? "Saving…" : saved ? "Update review" : "Submit review"}
          </button>
          <button type="button" onClick={runCheck} disabled={!ready || checking || fresh}>
            {checking && <Mark status="running" />}{checking ? "Checking…" : "Check my review"}
          </button>
        </div>
        <p className="hint">
          {ready ? "The check is optional. It compares your comment with your scores and your past reviews. It never changes a score."
            : "Give all three scores and write a comment to continue."}
        </p>

        <div role="status">
          {message && (
            <p className={message.ok ? "notice" : "notice bad"}>
              {message.text} {message.ok && next && <a href={next.href}>Next: {next.name}</a>}
            </p>
          )}
          {check && <CheckResult check={check} stale={!fresh} />}
        </div>
      </form>
    </div>
  );
}

// The words beside the mark carry the meaning, so screen readers skip the mark.
function Mark({ status }: { status: "running" | "done" | "pending" | "failed" }) {
  return (
    <span aria-hidden="true" className="mark">
      <StatusMark status={status} size={20} doneColor="#14213a" errorColor="#8f4a00" color="#52616b" />
    </span>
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
            <Mark status={VERDICT[f.status].mark} />
            <h3>{LABEL[d]}: {VERDICT[f.status].text.toLowerCase()}</h3>
            {f.status === "missing" && <p>Your comment gives no clear fact for this score.</p>}
            {f.status === "conflict" && <p>You gave {scores[d]}, which means: {RUBRIC[d][scores[d] - 1]} But you wrote:</p>}
            {f.quote && <blockquote>{f.quote}</blockquote>}
            {past && (
              <div className="precedent">
                <h4>You gave {past.name} {past[d]} for {monthName(past.month)}</h4>
                <p>{past.comment}</p>
              </div>
            )}
          </div>
        );
      })}
      {result.last_ask && !result.last_ask_answered && (
        <div className="finding">
          <Mark status="pending" />
          <h3>Last month&apos;s request: not mentioned</h3>
          <blockquote>{result.last_ask}</blockquote>
        </div>
      )}
      {result.question && <p className="question">{result.question}</p>}
    </div>
  );
}
