// Indexes every review that has no sentence vectors yet. Run once after seeding: npm run embed
import { createClient } from "@supabase/supabase-js";
import { sentences } from "../lib/verify.ts";

const db = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY);
const check = ({ data, error }) => {
  if (error) throw error;
  return data;
};

const reviews = check(await db.from("reviews").select("id, comment, sentences(review_id)"));
const todo = reviews.filter((r) => !r.sentences.length);
for (const [i, r] of todo.entries()) {
  const parts = sentences(r.comment);
  const rows = [];
  for (let j = 0; j < parts.length; j += 10) {
    const texts = parts.slice(j, j + 10);
    const { vectors } = check(await db.functions.invoke("embed", { body: { texts } }));
    rows.push(...texts.map((text, n) => ({ review_id: r.id, text, embedding: vectors[n] })));
  }
  check(await db.from("sentences").insert(rows));
  if ((i + 1) % 10 === 0) console.log(`${i + 1} of ${todo.length}`);
}
console.log("All reviews are indexed.");
