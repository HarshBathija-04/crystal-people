// Turns text into vectors with gte-small, which is built into Supabase Edge
// Functions. No extra API key, and review text stays inside the project.
// deno-lint-ignore no-explicit-any
const model = new (globalThis as any).Supabase.ai.Session("gte-small");

// A project can hold old (JWT) and new (sb_secret_) keys, so do not compare strings.
// Only a secret key can read `people`, so let the database decide.
async function isSecretKey(key: string | null) {
  if (!key) return false;
  const url = `${Deno.env.get("SUPABASE_URL")}/rest/v1/people?select=id&limit=1`;
  const res = await fetch(url, { headers: { apikey: key, Authorization: `Bearer ${key}` } });
  await res.body?.cancel();
  return res.ok;
}

Deno.serve(async (req) => {
  if (!(await isSecretKey(req.headers.get("apikey")))) {
    return new Response("Unauthorized", { status: 401 });
  }
  const { texts } = await req.json();
  if (!Array.isArray(texts) || texts.length < 1 || texts.length > 10) {
    return new Response("Send 1 to 10 texts", { status: 400 });
  }
  const vectors = [];
  for (const text of texts) {
    vectors.push(await model.run(text, { mean_pool: true, normalize: true }));
  }
  return Response.json({ vectors });
});
