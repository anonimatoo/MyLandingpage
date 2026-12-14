# Progresso

- **Concluído** — checkout do commit auditado, landing e oferta de R$ 700, Digital Lab, CMS, CRM, Analytics, esquema Neon, autorização e SEO preservados. Complementadas demonstrações de segmentos, envio do simulador de orçamento pelo formulário, deduplicação concorrente e validade do cache PageSpeed, retenção configurável e concorrência no CI.
- **Decisões técnicas** — monólito Next.js com Node.js 24. Reuso do PostgreSQL para a reserva temporária de análise. Suíte local usa Chromium e PostgreSQL embarcado.
- **Problemas encontrados** — Vercel retornou 403 ao consultar `meuprojeto`. O status do commit base confirma vínculo com o projeto, mas não o destino do deploy. O GitHub lista somente a branch `homologacao`, que é a padrão do repositório.
- **Validação** — Node 24, `npm ci`, lint, tipos, build, 29 testes Vitest e 13 testes Playwright aprovados. `npm audit` encontrou zero vulnerabilidades. Drizzle sem alterações de schema. Landing e entrada do painel respondem na prévia pessoal do Codex.
- **Pendente** — confirmar a branch de produção e o plano da equipe Vercel, gerar o Preview de homologação e verificar OAuth, PostgreSQL Neon, Google PageSpeed e retenção com serviços reais.
- **Último commit de referência** — `cbaf5efe637efc30fa699b271371c5ac69f36040` (base recuperada). Consulte `git log -1 --oneline` para o commit que contém esta atualização.
- **Próxima etapa** — confirmar a branch de produção da Vercel antes de mesclar o PR para homologação. Configure e aplique a migração à branch Neon de homologação antes dos testes com serviços reais.
