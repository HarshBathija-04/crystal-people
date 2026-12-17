"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getPeople, requireRole, saveReview } from "@/lib/db";
import { AiError, askReviews, checkDraft, type Answer, type Check } from "@/lib/ai";
import { DIMENSIONS, type Scores } from "@/lib/verify";
import { months } from "@/lib/months";

export async function login(form: FormData) {
  const id = String(form.get("id"));
  if ((await getPeople()).some((p) => p.id === id)) {
    (await cookies()).set("uid", id, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" });
  }
  redirect("/");
}

export async function logout() {
  (await cookies()).delete("uid");
  redirect("/");
}

export type Draft = { employeeId: string; month: string; scores: Scores; comment: string };
type Result<T> = { data: T; error?: undefined } | { data?: undefined; error: string };

// Server actions are public endpoints, so every input is checked again here.
async function validate(d: Draft): Promise<string | null> {
  if (!(await getPeople()).some((p) => p.id === d.employeeId && p.role === "employee")) return "Choose an employee.";
  if (!months().includes(d.month)) return "Choose a month from the list.";
  if (DIMENSIONS.some((k) => ![1, 2, 3, 4, 5].includes(d.scores?.[k]))) return "Give a score from 1 to 5 for all three.";
  const n = String(d.comment ?? "").trim().length;
  if (n < 20 || n > 2000) return "Write a comment of 20 to 2,000 characters.";
  return null;
}

async function run<T>(work: () => Promise<T>, fallback: string): Promise<Result<T>> {
  try {
    return { data: await work() };
  } catch (e) {
    if (e instanceof AiError) return { error: e.message };
    console.error(e);
    return { error: fallback };
  }
}

export async function submitReview(d: Draft): Promise<Result<true>> {
  await requireRole("manager");
  const problem = await validate(d);
  if (problem) return { error: problem };
  const { quality, attendance, teamwork } = d.scores;
  const result = await run(async () => {
    await saveReview({ employee_id: d.employeeId, month: d.month, quality, attendance, teamwork, comment: d.comment.trim() });
    return true as const;
  }, "The review was not saved. Try again.");
  revalidatePath("/");
  return result;
}

export async function checkReview(d: Draft): Promise<Result<Check>> {
  await requireRole("manager");
  const problem = await validate(d);
  if (problem) return { error: problem };
  return run(() => checkDraft(d.employeeId, d.month, d.scores, d.comment.trim()),
    "The check did not work. You can still submit the review.");
}

export async function askQuestion(question: string): Promise<Result<Answer>> {
  const user = await requireRole("employee"); // the id comes from the session, never from the browser
  const q = String(question).trim();
  if (q.length < 5 || q.length > 300) return { error: "Write a question of 5 to 300 characters." };
  return run(() => askReviews(user.id, q), "No answer came back. Try again.");
}
