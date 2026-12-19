# Funções do Supabase (cópia versionada)
Implantadas no projeto qnjzochkjedvtptndkms (cópia do que está no ar; reimplantar pelo Claude ou pelo painel).
- sincronizar-brevo (exige login): passa e-mail + cidade do leitor para a lista "Newsletter semanal" da Brevo ou remove. Segredo: BREVO_API_KEY.
- brevo-webhook (sem login, protegida por ?s=): recebe descadastro da Brevo e desliga a newsletter no perfil. Segredo: WEBHOOK_SECRET.
- agendar-campanha (sem login; ?id=<campanha>): agenda um RASCUNHO da Brevo cujo nome começa com "Newsletter semanal" (como no código; versão salva em 19/12/2026, v2 no ar) para o próximo sábado 8h (Brasília); recusa se a lista estiver vazia. Chamada pela tarefa de sexta via pg_net (net.http_get). Segredo: BREVO_API_KEY.
- Webhook na Brevo: "site_pinhao_vermelho_descadastro" (Marketing, ativo) aponta para brevo-webhook com ?s=WEBHOOK_SECRET.
