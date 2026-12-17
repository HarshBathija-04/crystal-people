import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { sentences, type Scores } from "./verify";

export type Person = { id: string; name: string; job: string; role: "manager" | "employee" };
export type Review = Scores & { id: number; employee_id: string; month: string; comment: string };

const REVIEW = "id, employee_id, month, quality, attendance, teamwork, comment";

// Server only: these variables have no NEXT_PUBLIC_ prefix, so they never reach the browser.
export function db() {
  const { SUPABASE_URL, SUPABASE_SECRET_KEY } = process.env;
  if (!SUPABASE_URL || !SUPABASE_SECRET_KEY) throw new Error("Set SUPABASE_URL and SUPABASE_SECRET_KEY.");
  return createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
}

function must<T>({ data, error }: { data: T | null; error: { message: string } | null }): T {
  if (error) throw new Error(error.message);
  return data as T;
}

export const getPeople = async () =>
  must(await db().from("people").select("*").order("name")) as Person[];

export const getReviews = async (employeeId: string) =>
  must(await db().from("reviews").select(REVIEW).eq("employee_id", employeeId).order("month", { ascending: false })) as Review[];

export const getSince = async (month: string) =>
  must(await db().from("reviews").select(REVIEW).gte("month", month)) as Review[];

/** The signed-in person. Demo login: the cookie holds an id, there is no password. */
export async function currentUser(): Promise<Person | null> {
  const id = (await cookies()).get("uid")?.value;
  if (!id) return null;
  return must(await db().from("people").select("*").eq("id", id).maybeSingle()) as Person | null;
}

export async function requireRole(role: Person["role"]) {
  const user = await currentUser();
  if (user?.role !== role) throw new Error("Not allowed.");
  return user;
}

async function embed(texts: string[]): Promise<number[][]> {
  const vectors: number[][] = [];
  for (let i = 0; i < texts.length; i += 10) { // the function takes 10 texts a call
    const { data, error } = await db().functions.invoke("embed", { body: { texts: texts.slice(i, i + 10) } });
    if (error) throw new Error(`embed: ${error.message}`);
    vectors.push(...data.vectors);
  }
  return vectors;
}

export async function saveReview(row: Omit<Review, "id">) {
  const { id } = must(await db().from("reviews").upsert(
    { ...row, updated_at: new Date().toISOString() },
    { onConflict: "employee_id,month" },
  ).select("id").single()) as { id: number };
  // The review is safe now. If indexing fails, `npm run embed` fills the gap later.
  try {
    must(await db().from("sentences").delete().eq("review_id", id));
    const parts = sentences(row.comment);
    const vectors = await embed(parts);
    must(await db().from("sentences").insert(parts.map((text, i) => ({ review_id: id, text, embedding: vectors[i] }))));
  } catch (e) {
    console.error("The review was saved but not indexed.", e);
  }
}

export type Match = Review & { sentence: string };

/** The k nearest past sentences for each text. */
export async function matchSentences(texts: string[], k: number, scope: { only_id?: string; skip_id?: string }) {
  const vectors = await embed(texts);
  const found = await Promise.all(vectors.map(async (query) =>
    must(await db().rpc("match_sentences", { query, k, ...scope })) as Match[]));
  return [...new Map(found.flat().map((m) => [m.id + m.sentence, m])).values()];
}
