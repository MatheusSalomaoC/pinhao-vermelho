import { createClient } from "jsr:@supabase/supabase-js@2";

// Passa o leitor logado (e-mail + cidade) para a lista "Newsletter semanal" da Brevo,
// ou tira da lista quando ele desliga a newsletter ou exclui a conta.
// A chave da Brevo fica só no segredo BREVO_API_KEY (definido no painel do Supabase).
const BREVO = "https://api.brevo.com/v3";
const NOME_LISTA = "Newsletter semanal";
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (o: unknown, s = 200) =>
  new Response(JSON.stringify(o), { status: s, headers: { ...cors, "Content-Type": "application/json" } });

async function brevo(h: HeadersInit, path: string, init: RequestInit = {}) {
  const r = await fetch(BREVO + path, { ...init, headers: h });
  const t = await r.text();
  let d: any = null;
  try { d = t ? JSON.parse(t) : null; } catch { d = t; }
  return { ok: r.ok, status: r.status, d };
}

async function garantirLista(h: HeadersInit): Promise<number> {
  const r = await brevo(h, "/contacts/lists?limit=50");
  const achou = (r.d?.lists ?? []).find((l: any) => l.name === NOME_LISTA);
  if (achou) return achou.id;
  const f = await brevo(h, "/contacts/folders?limit=1");
  const folderId = f.d?.folders?.[0]?.id ?? 1;
  const c = await brevo(h, "/contacts/lists", { method: "POST", body: JSON.stringify({ name: NOME_LISTA, folderId }) });
  if (!c.ok) throw new Error("lista: " + JSON.stringify(c.d));
  return c.d.id;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const key = Deno.env.get("BREVO_API_KEY");
  if (!key) return json({ ok: false, erro: "nao_configurado" }, 503);

  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
  });
  const { data: { user } } = await sb.auth.getUser();
  if (!user?.email) return json({ ok: false, erro: "sem_login" }, 401);

  let corpo: any = {};
  try { corpo = await req.json(); } catch { /* sem corpo */ }

  let ativo = false;
  let cidade = "";
  if (!corpo?.remover) {
    const { data } = await sb.from("perfis").select("cidade,newsletter").eq("id", user.id).single();
    cidade = data?.cidade ?? "";
    ativo = !!data?.newsletter && !!cidade;
  }

  const h = { "api-key": key, "content-type": "application/json", accept: "application/json" };
  try {
    const listId = await garantirLista(h);
    await brevo(h, "/contacts/attributes/normal/CIDADE", { method: "POST", body: JSON.stringify({ type: "text" }) }); // ignora se já existe
    if (ativo) {
      const r = await brevo(h, "/contacts", {
        method: "POST",
        body: JSON.stringify({ email: user.email, attributes: { CIDADE: cidade }, listIds: [listId], updateEnabled: true, emailBlacklisted: false }),
      });
      if (!r.ok) return json({ ok: false, erro: "brevo", detalhe: r.d }, 502);
    } else {
      await brevo(h, `/contacts/lists/${listId}/contacts/remove`, { method: "POST", body: JSON.stringify({ emails: [user.email] }) });
      if (corpo?.remover) await brevo(h, `/contacts/${encodeURIComponent(user.email)}`, { method: "DELETE" });
    }
    return json({ ok: true, ativo });
  } catch (e) {
    return json({ ok: false, erro: "falha", detalhe: String(e) }, 500);
  }
});
