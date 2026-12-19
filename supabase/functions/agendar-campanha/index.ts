// Agenda o rascunho da newsletter semanal na Brevo para o proximo sabado 08:00 (Brasilia).
// So mexe em rascunhos cujo nome comeca com "Newsletter semanal" e so se a lista tiver contatos.
const API = "https://api.brevo.com/v3";
const J = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json" } });

Deno.serve(async (req) => {
  const key = Deno.env.get("BREVO_API_KEY");
  if (!key) return J({ erro: "nao_configurado" }, 503);
  const h = { "api-key": key, "content-type": "application/json", accept: "application/json" };
  const url = new URL(req.url);
  const id = Number(url.searchParams.get("id") || "0");
  if (!id) return J({ erro: "id_ausente" }, 400);
  const r = await fetch(`${API}/emailCampaigns/${id}`, { headers: h });
  if (!r.ok) return J({ erro: "campanha_nao_encontrada" }, 404);
  const c = await r.json();
  if (c.status !== "draft") return J({ erro: "nao_e_rascunho", status: c.status }, 409);
  if (!String(c.name || "").startsWith("Newsletter semanal")) return J({ erro: "nome_nao_permitido" }, 403);
  const ids: number[] = (c.recipients?.lists || []).map((x: unknown) => Number(x));
  let total = 0;
  for (const l of ids) {
    const lr = await fetch(`${API}/contacts/lists/${l}`, { headers: h });
    if (lr.ok) total += (await lr.json()).uniqueSubscribers || 0;
  }
  if (total < 1) return J({ erro: "lista_vazia" }, 409);
  // proximo sabado 11:00 UTC = 08:00 em Brasilia
  const now = new Date();
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 11, 0, 0));
  let add = (6 - d.getUTCDay() + 7) % 7;
  if (add === 0 && d.getTime() <= now.getTime() + 10 * 60000) add = 7;
  d.setUTCDate(d.getUTCDate() + add);
  const p = await fetch(`${API}/emailCampaigns/${id}`, { method: "PUT", headers: h, body: JSON.stringify({ scheduledAt: d.toISOString() }) });
  if (!p.ok) return J({ erro: "falha_agendar", detalhe: (await p.text()).slice(0, 300) }, 502);
  return J({ ok: true, agendado_para: d.toISOString(), contatos: total });
});
