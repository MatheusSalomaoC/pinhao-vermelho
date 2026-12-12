# Funções do Supabase (cópia versionada)
Implantadas no projeto qnjzochkjedvtptndkms (cópia do que está no ar; reimplantar pelo Claude ou pelo painel).
- sincronizar-brevo (exige login): passa e-mail + cidade do leitor para a lista "Newsletter semanal" da Brevo ou remove. Segredo: BREVO_API_KEY.
- brevo-webhook (sem login, protegida por ?s=): recebe descadastro da Brevo e desliga a newsletter no perfil. Segredo: WEBHOOK_SECRET.
