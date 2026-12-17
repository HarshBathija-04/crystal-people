// Turns text into vectors with gte-small, which is built into Supabase Edge
// Functions. No extra API key, and review text stays inside the project.
// deno-lint-ignore no-explicit-any
const model = new (globalThis as any).Supabase.ai.Session("gte-small");

const env = (name: string) => Deno.env.get(name) ?? "";
const allowed = [
  env("SUPABASE_SERVICE_ROLE_KEY"),
  ...Object.values(JSON.parse(env("SUPABASE_SECRET_KEYS") || "{}")),
].filter(Boolean);

Deno.serve(async (req) => {
  // The gateway JWT check is off because new secret keys are not JWTs, so check here.
  if (!allowed.includes(req.headers.get("apikey") ?? "")) {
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
