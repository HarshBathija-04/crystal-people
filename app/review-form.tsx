"use client";

import { useEffect, useState, useTransition } from "react";
import { monthName } from "@/lib/months";
import { DIMENSIONS, LABEL, RUBRIC, type Dimension, type Scores } from "@/lib/verify";
import type { Check } from "@/lib/ai";
import type { Review } from "@/lib/db";
import BorderGlow from "@/components/react-bits/BorderGlow";
import RubberSegment from "@/components/react-bits/RubberSegment";
import ShinyText from "@/components/react-bits/ShinyText";
import StatusMark from "@/components/react-bits/StatusMark";
import { checkReview, submitReview } from "./actions";
import { Icon } from "./shell";

const COLOR = { quality: "#1f6feb", attendance: "#c4511a", teamwork: "#0b7d6e" };
const VERDICT = {
  backed: { text: "Backed up", mark: "done" },
  missing: { text: "Not explained", mark: "pending" },
  conflict: { text: "Does not match", mark: "failed" },
} as const;

type Props = {
  employeeId: string;
  month: string;
  past: Review[]; // before this month, newest first
  saved?: Review;
  next?: { name: string; href: string };
};

export default function ReviewForm({ employeeId, month, past, saved, next }: Props) {
  const [scores, setScores] = useState<Partial<Scores>>(saved ?? {});
  const [comment, setComment] = useState(saved?.comment ?? "");
  const [check, setCheck] = useState<(Check & { of: string }) | null>(null);
  const [checkError, setCheckError] = useState("");
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [checking, startCheck] = useTransition();
  const [saving, startSave] = useTransition();

  const draft = { employeeId, month, scores: scores as Scores, comment };
  const now = JSON.stringify([DIMENSIONS.map((d) => scores[d]), comment.trim()]);
  const [stored, setStored] = useState(now);
  const ready = DIMENSIONS.every((d) => scores[d]) && comment.trim().length >= 20;
  const fresh = check?.of === now; // an unchanged draft is never sent to the AI twice

  // Warn before an unsaved draft is lost to a click on another person.
  const dirty = now !== stored;
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  useEffect(() => {
    document.querySelector(".faces [aria-current]")?.scrollIntoView({ inline: "center", block: "nearest", behavior: "instant" });
  }, []);

  const runCheck = () => startCheck(async () => {
    setCheckError("");
    const r = await checkReview(draft);
    if (r.error !== undefined) setCheckError(r.error);
    else setCheck({ ...r.data, of: now });
  });
  const save = () => startSave(async () => {
    const r = await submitReview(draft);
    if (r.error === undefined) setStored(now);
    setMessage(r.error !== undefined ? { ok: false, text: r.error } : { ok: true, text: "Review saved." });
  });

  return (
    <div className="desk">
      <form className="card review" onSubmit={(e) => { e.preventDefault(); save(); }}>
        {DIMENSIONS.map((d) => (
          <div className="score" key={d}>
            <h2>{LABEL[d]}</h2>
            <RubberSegment items={["1", "2", "3", "4", "5"]} value={scores[d] ? String(scores[d]) : ""} size="lg"
              aria-label={`${LABEL[d]}, from 1 to 5`} trackColor="#eaf0f8" textColor="#0e1c33" thumbColor={COLOR[d]}
              activeTextColor="#fff" radius={12} onChange={(v) => setScores((s) => ({ ...s, [d]: Number(v) }))} />
            <p className="hint" aria-live="polite">{scores[d] ? RUBRIC[d][scores[d] - 1] : "1 is lowest, 5 is highest."}</p>
          </div>
        ))}
        <label htmlFor="comment">Comment</label>
        <textarea id="comment" rows={5} required minLength={20} maxLength={2000} value={comment}
          placeholder="What happened this month?" aria-describedby="comment-hint" onChange={(e) => setComment(e.target.value)} />
        <p className="hint" id="comment-hint">The employee reads this word for word.</p>
        <div className="actions">
          <button className="primary" disabled={!ready || saving}>
            {saving ? "Saving…" : saved ? "Update review" : "Submit review"}
          </button>
          {!ready && <span className="hint">Give all three scores and write a comment first.</span>}
        </div>
        <div role="status">
          {message && (
            <p className={message.ok ? "notice" : "notice bad"}>
              <span>{message.text}</span>
              {message.ok && next && <a className="button" href={next.href}>Review {next.name}</a>}
            </p>
          )}
        </div>
      </form>

      <div className="beside">
        <BorderGlow className="ai" backgroundColor="#ffffff" borderRadius={16} glowColor="215 90 60" colors={["#1f6feb", "#7db4ff", "#0f9d8a"]} glowRadius={24} animated>
          <section className="checker">
            <h2><Icon name="spark" /> Fairness check</h2>
            <p className="hint">AI compares your comment with your scores and with similar work you reviewed before. It never changes a score.</p>
            <div role="status">
              {checkError && <p className="bad">{checkError}</p>}
              {checking
                ? <p className="reading"><Mark status="running" /> <ShinyText text="Comparing with your past reviews…" color="#55637a" shineColor="#9cc6ff" /></p>
                : check && <CheckResult check={check} stale={!fresh} />}
            </div>
            <button type="button" onClick={runCheck} disabled={!ready || checking || fresh}>
              {check && !fresh ? "Check again" : "Check my review"}
            </button>
          </section>
        </BorderGlow>

        <section className="card past">
          <h2>Past reviews</h2>
          {past.length === 0 && <p className="hint">This is the first review.</p>}
          {past.map((r, i) => (
            <details key={r.id} open={i === 0}>
              <summary><span>{monthName(r.month)}</span><Chips scores={r} /></summary>
              <p>{r.comment}</p>
            </details>
          ))}
        </section>
      </div>
    </div>
  );
}

/** The three scores in a fixed order and colour. */
export function Chips({ scores }: { scores: Scores }) {
  return (
    <span className="chips">
      {DIMENSIONS.map((d: Dimension) => (
        <span key={d} className={d} title={`${LABEL[d]}: ${scores[d]}`}><span className="sr">{LABEL[d]} </span>{scores[d]}</span>
      ))}
    </span>
  );
}

// The words beside the mark carry the meaning, so screen readers skip the mark.
function Mark({ status }: { status: "running" | "done" | "pending" | "failed" }) {
  return (
    <span aria-hidden="true" className="mark">
      <StatusMark status={status} size={22} doneColor="#16794a" errorColor="#b42318" color="#55637a" />
    </span>
  );
}

function CheckResult({ check: { scores, result, precedents }, stale }: { check: Check; stale: boolean }) {
  return (
    <div className={stale ? "check stale" : "check"}>
      {stale && <p className="hint">You changed the draft after this check.</p>}
      {DIMENSIONS.map((d) => {
        const f = result[d];
        const past = precedents.find((p) => p.id === f.precedent_id);
        return (
          <div key={d} className={`finding ${f.status}`}>
            <Mark status={VERDICT[f.status].mark} />
            <h3>{LABEL[d]} <span>{VERDICT[f.status].text}</span></h3>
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
        <div className="finding missing">
          <Mark status="pending" />
          <h3>Last month&apos;s request <span>Not mentioned</span></h3>
          <blockquote>{result.last_ask}</blockquote>
        </div>
      )}
      {result.question && <p className="question">{result.question}</p>}
    </div>
  );
}
