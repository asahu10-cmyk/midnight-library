// Supabase Edge Function: text -> 384-dim embeddings using the built-in gte-small model (free).
// Deploy: npx supabase functions deploy embed --project-ref $SUPABASE_PROJECT_REF --use-api
// Call from the server with: Authorization: Bearer <SERVICE_ROLE_KEY>, body {"inputs": ["text", ...]} (max 8 per call)
declare const Supabase: { ai: { Session: new (model: string) => { run: (input: string, opts: Record<string, unknown>) => Promise<Iterable<number>> } } };
declare const Deno: { serve: (handler: (request: Request) => Response | Promise<Response>) => void };

const session = new Supabase.ai.Session("gte-small");

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  try {
    const { inputs } = await req.json();
    if (!Array.isArray(inputs) || inputs.length === 0 || inputs.length > 8) {
      return Response.json({ error: "inputs must be 1-8 strings" }, { status: 400 });
    }
    const embeddings: number[][] = [];
    for (const raw of inputs) {
      const text = String(raw).slice(0, 4000);
      const out = await session.run(text, { mean_pool: true, normalize: true });
      embeddings.push(Array.from(out));
    }
    return Response.json({ embeddings });
  } catch (e) {
    return Response.json({ error: String(e) }, { status: 500 });
  }
});
