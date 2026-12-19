import { createClient } from "jsr:@supabase/supabase-js@2";

// Recebe os avisos da Brevo (descadastro, spam, e-mail inválido) e desliga a newsletter
// no perfil do leitor. Protegido por um segredo na URL (?s=...), guardado em WEBHOOK_SECRET.
const DESLIGAM = ["unsubscribe", "unsubscribed", "spam", "hard_bounce", "hardBounce", "blocked", "invalid_email"];

Deno.serve(async (req) => {
  const segredo = Deno.env.get("WEBHOOK_SECRET");
  const s = new URL(req.url).searchParams.get("s");
  if (!segredo || s !== segredo) return new Response("negado", { status: 401 });
  if (req.method !== "POST") return new Response("ok");

  let ev: any = {};
  try { ev = await req.json(); } catch { return new Response("corpo invalido", { status: 400 }); }
  const tipo = String(ev.event ?? ev.type ?? "").toLowerCase();
  const email = ev.email ?? ev["email"];
  if (!email || !DESLIGAM.includes(tipo)) return new Response("ignorado");

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { error } = await admin.rpc("desligar_newsletter_por_email", { p_email: email });
  return new Response(error ? "erro" : "ok", { status: error ? 500 : 200 });
});
