"use client";

import { motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { monthName } from "@/lib/months";
import { DIMENSIONS, LABEL, type Scores } from "@/lib/verify";

type Point = Scores & { id: number; month: string };
type Props = {
  reviews: Point[]; // oldest first
  draft?: { month: string; scores: Partial<Scores> }; // drawn live while a manager scores
  picked?: number;
  onPick?: (id: number) => void; // without it, a month links to its review on the page
};

const index = (month: string) => Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7));
const short = (month: string) => monthName(month).slice(0, 3);

/** Scores over time, drawn like a multi-pen temperature chart recorder: one lane for each score. */
export default function Recorder({ reviews, draft, picked, onPick }: Props) {
  const [over, setOver] = useState<number | null>(null);
  const still = useReducedMotion();
  const first = reviews[0]?.month ?? draft?.month;
  const end = draft?.month ?? reviews.at(-1)?.month;
  if (!first || !end) return null;

  const count = index(end) - index(first) + 1; // a month with no review keeps its space
  const x = (month: string) => ((index(month) - index(first) + 0.5) / count) * 100;
  const y = (score: number) => ((5 - score) / 4) * 100;
  const last = reviews.at(-1);
  const describe = (r: Point) =>
    `${monthName(r.month)}: ${DIMENSIONS.map((d) => `${LABEL[d].toLowerCase()} ${r[d]}`).join(", ")}`;

  return (
    <div className="recorder">
      {DIMENSIONS.map((d) => {
        const now = draft ? draft.scores[d] : last?.[d];
        return (
          <div className={`lane ${d}`} key={d}>
            <span className="lane-name">{LABEL[d]}</span>
            <div className="paper" aria-hidden="true">
              <em>5</em><em>1</em>
              <svg viewBox="0 0 100 100" preserveAspectRatio="none">
                <polyline points={reviews.map((r) => `${x(r.month)},${y(r[d])}`).join(" ")} />
                {draft && last && now && (
                  <motion.line className="live" x1={x(last.month)} y1={y(last[d])} x2={x(draft.month)}
                    initial={{ y2: y(last[d]) }} animate={{ y2: y(now) }} transition={{ duration: still ? 0 : 0.25 }} />
                )}
              </svg>
              {reviews.map((r) => (
                <i key={r.id} className={over === r.id || picked === r.id ? "dot on" : "dot"}
                  style={{ left: `${x(r.month)}%`, top: `${y(r[d])}%` }}>
                  {over === r.id && <b>{r[d]}</b>}
                </i>
              ))}
              {draft && now && <i className="dot pen" style={{ left: `${x(draft.month)}%`, top: `${y(now)}%` }} />}
            </div>
            <span className="lane-now">{now ?? "–"}</span>
          </div>
        );
      })}
      <div className="months">
        {reviews.map((r) => {
          const shared = {
            style: { left: `${x(r.month)}%`, width: `${100 / count}%` },
            "aria-label": describe(r),
            onPointerEnter: () => setOver(r.id),
            onPointerLeave: () => setOver(null),
            onFocus: () => setOver(r.id),
            onBlur: () => setOver(null),
            children: <span>{short(r.month)}</span>,
          };
          return onPick
            ? <button type="button" key={r.id} aria-pressed={picked === r.id} onClick={() => onPick(r.id)} {...shared} />
            : <a key={r.id} href={`#review-${r.id}`} {...shared} />;
        })}
        {draft && (
          <span className="this-month" style={{ left: `${x(draft.month)}%`, width: `${100 / count}%` }}>{short(draft.month)}</span>
        )}
      </div>
    </div>
  );
}
