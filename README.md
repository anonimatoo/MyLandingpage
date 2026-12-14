# CS Soluções Digitais

Landing Page comercial, portfólio, laboratório de ferramentas e painel administrativo para edição de conteúdo, atendimento e análise de interações. A página apresenta a oferta inicial de R$ 700,00. O preço e a vigência são editáveis.

## Executar localmente

Use Node.js 24 e npm. A clonagem deve apontar para o checkout que contém esta entrega.

```bash
npm ci
cp .env.example .env.local
npm run dev
```

A página pública está em `http://localhost:3000` e o painel em `/admin`. A configuração inicial mantém a oferta, os links do WhatsApp e as ferramentas do navegador disponíveis. O portfólio começa vazio e a fotografia tem um espaço reservado. Para salvar orçamentos, eventos e alterações, configure o Neon e rode `npm run db:migrate`. Para entrar no painel, configure o OAuth do GitHub e a lista de IDs autorizados.

## Conteúdo e ferramentas

No CS Control Center, edite as seções, FAQ, serviços, portfólio, oferta, redes sociais, SEO, WhatsApp e identidade visual. Use **Salvar rascunho** e **Abrir prévia** para revisar a edição. **Publicar** atualiza a página. Em Identidade visual, aponte a fotografia para `/images/perfil.webp` após incluir `public/images/perfil.webp`. Para trocar o logotipo padrão, indique uma URL HTTPS ou um caminho em `public/`. Os preços são guardados em centavos. A promoção aceita datas com fuso explícito, e o simulador de orçamento calcula itens com valores cadastrados e usa o preço da oferta vigente para a Landing Page quando falta um preço específico.

O Digital Lab inclui demonstrações por segmento, diagnóstico com oito perguntas, cálculo de oportunidades com cenários, link de WhatsApp e QR Code, cartão digital, resumo de orçamento e integração do Raio-X com o Google PageSpeed Insights. Pontuações do diagnóstico e projeções de receita são orientativas. O formulário de contato depende do Neon e mantém o WhatsApp como canal disponível. O monitoramento calcula visualizações, sessões e visitantes estimados mediante consentimento.

## Documentação

- [Arquitetura](docs/ARCHITECTURE.md)
- [Neon, tabelas e migrações](docs/DATABASE.md)
- [Implantação, credenciais e custos](docs/DEPLOYMENT.md)
- [Segurança e privacidade](docs/SECURITY.md)
- [Guia administrativo](docs/ADMIN_GUIDE.md)
- [Métricas e retenção](docs/ANALYTICS.md)
- [Testes e resultados](docs/TESTING.md)
- [Relatório de entrega](docs/RELATORIO.md)

A revisão mais recente está no [relatório de auditoria](docs/AUDITORIA.md). O [guia de configuração](docs/DEPLOYMENT.md) inclui valores necessários, onde obtê-los e o roteiro de homologação.
