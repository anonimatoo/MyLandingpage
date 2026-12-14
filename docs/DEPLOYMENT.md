# Configuração e publicação

Este guia prepara um ambiente de desenvolvimento, um de homologação e a produção. Neon, OAuth, Google e Vercel usam contas e dados da sua organização. Guarde os segredos em um cofre, em `.env.local` no computador de desenvolvimento e no painel de variáveis da Vercel.

## Variáveis de ambiente

| Variável | Quando preencher | Onde obter e onde usar |
| --- | --- | --- |
| `DATABASE_URL` | Obrigatória para CMS, CRM, analytics e Raio-X | No Neon, **Connect → Connection pooling** ativado. Copie a URL PostgreSQL da branch e do papel da aplicação. Use no servidor da Vercel e, quando aplicável, no ambiente local. |
| `DATABASE_URL_UNPOOLED` | Recomendada para migrações | Na mesma branch, abra **Connect**, desative **Connection pooling** e use o papel autorizado a executar DDL. Mantenha no ambiente administrativo que roda o Drizzle. O runtime Vercel pode operar sem esta variável. |
| `AUTH_GITHUB_ID` | Obrigatória para abrir o painel | Copie **Client ID** da OAuth App do ambiente, no GitHub. |
| `AUTH_GITHUB_SECRET` | Obrigatória para abrir o painel | Em **Client secrets** da OAuth App, gere e copie o segredo. Use exclusivamente no servidor. |
| `AUTH_SECRET` | Obrigatória para o painel | Gere um valor exclusivo por ambiente com `openssl rand -base64 32`. A aplicação exige pelo menos 32 caracteres. |
| `ADMIN_GITHUB_IDS` | Obrigatória para o painel | Consulte `https://api.github.com/users/USUARIO` para cada administrador. Copie os números do campo `id` e separe por vírgulas. |
| `AUTH_URL` | Recomendada para OAuth com domínio estável. Use explicitamente em produção e homologação | Origem HTTPS exata do ambiente, sem caminho ou barra final. Para desenvolvimento com `next dev`, use `http://localhost:3000`. O callback é configurado separadamente no GitHub. |
| `NEXT_PUBLIC_SITE_URL` | Obrigatória para SEO de produção | Origem pública final, por exemplo, o domínio personalizado cadastrado na Vercel. Este valor é público e precisa estar presente antes do build. Deixe em branco em homologação. |
| `RATE_LIMIT_SECRET` | Necessária para gravar eventos e orçamentos quando `AUTH_SECRET` estiver ausente. Preferível como segredo independente | Gere com `openssl rand -base64 32`. Se ficar em branco, a aplicação usa `AUTH_SECRET`. |
| `PAGESPEED_API_KEY` | Obrigatória para habilitar o Raio-X | Crie em Google Cloud **APIs e serviços → Credenciais**, com restrição para PageSpeed Insights API. Use só no servidor. |
| `PAGESPEED_DAILY_BUDGET` | Opcional | Inteiro de 1 a 1000. O padrão é 50 novas chamadas ao Google por dia UTC. Escolha de acordo com a cota do projeto Google. |
| `PAGESPEED_CACHE_HOURS` | Opcional | Validade dos novos resultados em horas, entre 1 e 168. Padrão: 6. |
| `ANALYTICS_RETENTION_DAYS` | Opcional | Janela para a rotina de retenção, entre 1 e 90 dias. Padrão: 90. |
| `PREVIEW_ORIGIN` | Opcional, para proxy de homologação externo | Origem HTTPS exata, sem caminho. Use apenas quando o proxy exigir um alias de origem aceito pelas APIs públicas. |

Na Vercel, `VERCEL`, `VERCEL_URL` e `VERCEL_ENV` são variáveis de sistema. Habilite **Automatically expose System Environment Variables** se o projeto estiver configurado para ocultá-las. Mantenha `NODE_ENV` sob controle do Next.js. Não copie valores de teste da pasta `tests`.

## 1. Criar o banco no Neon

1. No [Neon Console](https://console.neon.tech/), crie um projeto Postgres na região próxima à função da Vercel. Faça uma branch de homologação com dados de teste, evitando uma cópia de CRM com dados pessoais.
2. Confira projeto, branch, banco e papel no seletor **Connect**. Para o servidor, copie a URL com pooling. Preserve os parâmetros fornecidos pelo Neon, inclusive os de TLS. Para o Drizzle, copie a URL sem pooling na mesma branch, com um papel que tenha autorização para criar e alterar o schema.
3. No computador de administração, use Node.js 24 e rode `npm ci`. Copie `.env.example` para `.env.local` e preencha as duas URLs da branch escolhida. As variáveis do processo, quando já definidas, têm precedência sobre o arquivo.
4. Inspecione o SQL em `drizzle/` e rode `npm run db:migrate`. O comando usa a conexão direta em `DATABASE_URL_UNPOOLED` e aceita `DATABASE_URL` como alternativa se a primeira estiver ausente. Confirme que a tabela `analytics_events`, os índices e a tabela de controle das migrações foram criados no banco correto.
5. Use um papel separado, sem DDL, para o runtime quando a organização puder administrá-lo. Dê a ele leitura/escrita nas tabelas da aplicação conforme `docs/DATABASE.md`, incluindo atualização de `rate_buckets`, gravação de `analytics_events` e as operações de CRM. Execute a retenção com papel autorizado a excluir eventos e registros vencidos. Revise permissões em uma branch de homologação.
6. Agende `npm run db:retention` diariamente em um executor autorizado, com a sua `DATABASE_URL`. O agendador não é criado pelo build da aplicação. Confira a execução diária e a janela de 90 dias antes de ligar a coleta em produção. [Neon: conexões](https://neon.com/docs/connect/connect-from-any-app) · [Drizzle com Neon](https://orm.drizzle.team/docs/connect-neon)

## 2. Configurar o GitHub OAuth e o administrador

1. Abra [GitHub → Settings → Developer settings → OAuth Apps](https://github.com/settings/developers). Use **New OAuth App**. Crie uma aplicação separada para cada origem estável usada em desenvolvimento, homologação e produção.
2. Em **Homepage URL**, informe a origem do ambiente. Em **Authorization callback URL**, use o valor completo indicado abaixo. Verifique o protocolo e o domínio antes de salvar.
   - Desenvolvimento local: `http://localhost:3000/api/auth/callback/github`.
   - Homologação com alias estável: `https://SEU-ALIAS/api/auth/callback/github`.
   - Produção: `https://SEU-DOMINIO/api/auth/callback/github`.
3. Copie o Client ID e gere um Client Secret. Configure `AUTH_GITHUB_ID`, `AUTH_GITHUB_SECRET`, `AUTH_URL`, `AUTH_SECRET` e `ADMIN_GITHUB_IDS` conforme a tabela. Configure o ID numérico da conta, mesmo que o nome de usuário seja fácil de memorizar. Guarde o segredo GitHub separadamente da chave de sessão.
4. Abra `/admin`, selecione **Entrar com GitHub** e teste com a conta autorizada. Em outro perfil de navegador, teste uma conta autorizada no GitHub mas ausente da lista do painel. Inspecione se o cookie da sessão usa `Secure` e `HttpOnly` no HTTPS. Troque a origem do OAuth e o callback em conjunto quando mudar o domínio.
5. Pré-visualizações com URLs efêmeras podem ser usadas para validar a página pública. Para validar o OAuth nessas versões, use um alias fixo ou a homologação estável com sua própria OAuth App. [GitHub: criação de OAuth App](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/creating-an-oauth-app) · [Auth.js: implantação](https://authjs.dev/getting-started/deployment)

## 3. Habilitar o Raio-X com Google PageSpeed Insights

1. Entre no [Google Cloud Console](https://console.cloud.google.com/) e selecione ou crie o projeto da organização. Em **APIs e serviços → Biblioteca**, localize **PageSpeed Insights API** e ative a API.
2. Em **APIs e serviços → Credenciais**, crie uma **chave de API**. Em **Restrições de API**, escolha somente PageSpeed Insights API. Restrições de IP exigem um IP de saída estável. Evite habilitar um serviço pago de IP fixo apenas para testar; primeiro confira as opções do projeto e da Vercel.
3. Configure `PAGESPEED_API_KEY` no servidor e defina `PAGESPEED_DAILY_BUDGET` de acordo com a cota em **APIs e serviços → PageSpeed Insights API → Cotas**. Verifique se há requerimentos de faturamento no seu projeto. A aplicação usa cache por estratégia/URL por seis horas e faz análise por celular ou desktop.
4. Abra **CS Raio-X Digital** e consulte um site público sob sua responsabilidade. Confirme a primeira resposta, o estado sem métricas opcionais e uma repetição servida do cache. O formulário informa que o URL fornecido vai ao Google. Evite URLs com tokens, endereços privados ou parâmetros confidenciais. [Guia oficial da API](https://developers.google.com/speed/docs/insights/v5/get-started)

## 4. Preparar a Vercel

1. Abra o projeto existente `meuprojeto` na equipe `clayron-silva-s-projects`. Em **Settings → Git**, verifique a conexão com `anonimatoo/MyLandingpage` e confirme `main` como branch de produção antes de enviar alterações para `homologacao`. Escolha o preset **Next.js**, a raiz do checkout como Root Directory e Node.js 24. Use as configurações padrão de build do Next.js. As migrações devem apontar para o banco deliberadamente selecionado fora do build.
2. Em **Settings → Domains**, configure o domínio de homologação ou produção e ajuste o DNS conforme a Vercel indicar. Aguarde a validação e o HTTPS. Para a produção, use o domínio final no OAuth, em `AUTH_URL` e em `NEXT_PUBLIC_SITE_URL`.
3. Em **Settings → Environment Variables**, cadastre os valores do ambiente correspondente. Selecione separadamente os escopos **Production**, **Preview** e, se desejar sincronizar configurações, **Development**. Use uma branch Neon isolada e credenciais próprias em cada escopo. Marque os valores privados como sensíveis quando a plataforma oferecer essa opção. O runtime não precisa da URL de migração se o Drizzle roda fora da Vercel.
4. Gere uma Preview e verifique o status de build, o sitemap/noindex esperado e o console da função. Use um alias estável com credenciais de homologação para os testes OAuth. A publicação no domínio final depende de aprovação. Mudanças de variáveis precisam de um build/deploy novo para valerem no site publicado.
5. Na homologação, faça o checklist abaixo com credenciais reais e dados de teste. Depois, execute o plano de publicação e confirme o provisionamento de retenção. [Vercel: variáveis](https://vercel.com/docs/environment-variables) · [Vercel: cabeçalhos de requisição](https://vercel.com/docs/headers/request-headers)

## Checklist com integrações reais

- Entre e saia do painel e teste uma conta fora da lista. Abra as rotas privadas em uma janela sem sessão.
- No painel, altere título, URL de foto, URL de logo, serviço, projeto, preço e promoção. Salve, compare rascunho e site público e publique um conteúdo autorizado.
- Na landing, rejeite as métricas e verifique que `/api/events` não é chamado. Depois permita e faça uma visualização e um clique no WhatsApp. A API deve devolver **204** e a janela cliente deve abrir o link. Procure a visualização e o clique em **Analytics** e no CSV. Confira no Neon com `SELECT type, element, count(*) FROM analytics_events WHERE created_at > now() - interval '10 minutes' GROUP BY type,element ORDER BY type,element;`.
- Envie um orçamento com dados fictícios de homologação, confirme o contato e a solicitação, teste filtro, observação, CSV, exclusão e o acesso ao WhatsApp.
- Confirme a execução da análise PageSpeed, a cota e o cache, e confira a execução real do job de retenção no executor escolhido.
- Valide no domínio autorizado `/robots.txt`, `/sitemap.xml`, canonical, metadados Open Graph e o bloqueio de indexação do painel. Rode novamente a verificação visual e Lighthouse.

## Custos e operação

A tabela oficial da Vercel indica Pro a partir de US$ 20/mês. O plano Hobby é destinado a uso pessoal não comercial. Funções, tráfego, cache, builds e domínios podem impactar a fatura. No Neon, monitore armazenamento, computação, transferência, quantidade de branches e janela de restauração. As cotas do Free dependem do plano vigente. O painel lê métricas diretamente do banco; crescimento de tráfego aumenta escrita e custo de agregação. O PageSpeed usa a cota do projeto Google, com controle local adicional. Configure limites e alertas das contas antes de aumentar o volume. Hospedagem de imagens, domínio e executor de tarefas agendadas dependem das suas escolhas de operação. [Vercel preços](https://vercel.com/pricing) · [Termos da Vercel](https://vercel.com/legal/terms) · [Neon preços](https://neon.com/pricing)
