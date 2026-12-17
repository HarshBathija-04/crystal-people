"use client";

import { useState } from "react";
import { monthName } from "@/lib/months";
import { LABEL, type Dimension } from "@/lib/verify";
import Counter from "@/components/react-bits/Counter";
import SpotlightCard from "@/components/react-bits/SpotlightCard";

type Point = { month: string; value: number };
const GLOW = { quality: "#1f6feb", attendance: "#e0662a", teamwork: "#0f9d8a" };
const short = (month: string) => monthName(month).slice(0, 3);

/** One score: the latest value, the change since the month before, and the trend. Points are oldest first. */
export default function ScoreCard({ dimension: d, points, decimals = 0 }: { dimension: Dimension; points: Point[]; decimals?: number }) {
  const [over, setOver] = useState<number | null>(null);
  const last = points.at(-1);
  if (!last) return null;
  const before = points.at(-2);
  const change = before ? Number((last.value - before.value).toFixed(decimals)) : 0;
  const x = (i: number) => ((i + 0.5) / points.length) * 100;
  const y = (v: number) => 94 - ((v - 1) / 4) * 84;
  const line = points.map((p, i) => `${x(i)},${y(p.value)}`).join(" ");
  const shown = over ?? points.length - 1;

  return (
    <SpotlightCard theme="light" spotlightColor={GLOW[d]} intensity={0.3} className={`card score-card ${d}`}>
      <h2>{LABEL[d]}</h2>
      <p className="big">
        <Counter value={last.value} decimals={decimals} fontSize={44} fontWeight={700} motionBlur={false} />
        <small>of 5</small>
        {before && (
          <span className={change > 0 ? "delta up" : change < 0 ? "delta down" : "delta"}>
            {change === 0 ? "No change" : `${change > 0 ? "Up" : "Down"} ${Math.abs(change)}`}
          </span>
        )}
      </p>
      <div className="trend" onPointerLeave={() => setOver(null)}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <polygon points={`${x(0)},100 ${line} ${x(points.length - 1)},100`} />
          <polyline points={line} />
        </svg>
        <i style={{ left: `${x(shown)}%`, top: y(points[shown].value) * 0.7 }} aria-hidden="true">
          {over !== null && <b>{points[over].value.toFixed(decimals)}</b>}
        </i>
        <ol>
          {points.map((p, i) => (
            <li key={p.month} onPointerEnter={() => setOver(i)} className={i === shown ? "on" : ""}>
              {short(p.month)}<span className="sr">: {p.value.toFixed(decimals)}</span>
            </li>
          ))}
        </ol>
      </div>
    </SpotlightCard>
  );
}
