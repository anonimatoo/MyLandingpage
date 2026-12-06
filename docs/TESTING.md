# Testes

Com Node.js 24, execute:

```bash
npm ci
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run e2e
npm audit
```

Se houver um Chromium compatível instalado, passe `CHROMIUM_PATH=/caminho/chromium` ao rodar Playwright. A suíte usa o build de produção na porta 3100. Em CI, Playwright instala Chromium e as dependências de execução.

Os testes de unidade verificam simulação, diagnóstico, validade da promoção, composição de links, CSV, validação de contatos, eventos e escopo de URLs. Os testes de integração executam a migração inicial em PGlite, com transporte Neon HTTP substituído por um adaptador local que executa as consultas no PostgreSQL embarcado. Verificam deduplicação, agregação, publicação de conteúdo, controle de concorrência, orçamento atômico, limite de requisições e comportamento do Raio-X sem chave.

A suíte de navegador testa navegação e responsividade em desktop, tablet e smartphone, troca de tema, teclado e foco no modal, promoção, links do WhatsApp, ferramentas, exportação de QR Code e cartão, negação administrativa e mensagens de indisponibilidade. Os testes locais do dashboard e do CRM cobrem suas operações de banco e a proteção da rota, com OAuth real pendente.

Para reproduzir o Lighthouse, inicie `npm run start` após o build e execute `npx lighthouse http://localhost:3000 --preset=desktop --output=json`. Para o perfil móvel use o mesmo comando sem `--preset=desktop`. Os resultados de laboratório variam conforme a máquina, e a prévia bloqueia indexação de propósito.

Em uma implantação isolada e com credenciais, complete os testes de login de conta autorizada e não autorizada, a aplicação de migrações no Neon, o fluxo autenticado de CMS e CRM, o CSV administrativo, o recebimento real de contatos e o retorno da API PageSpeed. Valide novamente métricas e acessibilidade no domínio final.

## Verificações adicionadas na auditoria

Playwright executa dois escopos no Chromium. O primeiro carrega a página sem credenciais e verifica os estados públicos, inclusive formulário com JavaScript desativado e contraste com axe em 320 px. O segundo executa uma cópia isolada do build com um PostgreSQL embarcado efêmero e transporte HTTP local. Assim, publicações de teste não são gravadas no cache da aplicação pública. A suíte assina sessões temporárias com Auth.js e usa chaves exclusivas de teste. As credenciais de teste não são colocadas nas variáveis da aplicação entregue.

O segundo escopo cobre a gravação, a recusa e o reenvio de eventos na jornada completa, os relatórios de métricas, a autorização e expiração de sessão e a edição completa de conteúdo, além do CRM e de sua exportação. O teste do PageSpeed no Vitest intercepta o provedor para conferir o contrato, as métricas ausentes, o cache e o limite diário. Use [o roteiro de homologação](DEPLOYMENT.md) para os testes com serviços reais.
