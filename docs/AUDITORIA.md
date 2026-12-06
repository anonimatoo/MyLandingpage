# Auditoria da CS Soluções Digitais

Auditoria realizada em 6 de dezembro de 2026, no horário de São Paulo.

A revisão inspecionou o código-fonte, a árvore de dependências, o schema Drizzle, a migração SQL, os Route Handlers, as Server Actions, a autenticação, os componentes, os fluxos do Digital Lab e as configurações de implantação. Houve execução independente no navegador e no banco local. As integrações reais foram separadas dos resultados locais.

## Problemas e correções

| Gravidade | Achado | Correção ou risco residual |
| --- | --- | --- |
| Alta | Antes da hidratação ou sem JavaScript, o formulário comercial podia usar GET e colocar nome, telefone, e-mail e mensagem na URL. | Formulário com método POST, proteção de múltiplos envios, tempo limite de conexão e envio desativado na prévia do rascunho. |
| Alta | A confirmação de gravação das métricas usava uma simulação HTTP que não reproduzia os tipos de resposta do PostgreSQL e não exercitava o navegador. | Aprovado localmente o caminho navegador → API → driver Neon HTTP → PostgreSQL/PGlite → Dashboard e CSV, com OIDs reais no adaptador. A conectividade com o Neon hospedado requer homologação. |
| Média | O mesmo clique comercial podia gerar eventos auxiliares além do clique, e uma visita podia iniciar outra contagem ao alternar consentimento novamente. | Um evento comercial por clique com contexto, uma visualização por montagem consentida e deduplicação por UUID no banco. Registros legados continuam legíveis. |
| Alta | Os testes de publicação e a prévia local compartilhavam os arquivos de cache e ISR do build. A conferência visual encontrou conteúdo de QA na prévia. | O teste autenticado roda em cópia temporária independente do build. O cache de dados do CMS também é separado por host e banco de conexão, e a página sem banco carrega diretamente o conteúdo padrão. |
| Baixa | Uma sondagem dinâmica de compatibilidade no Zod acionava a política CSP durante a inicialização, embora a página continuasse funcional. | Validação Zod em modo sem JIT. A CSP continua bloqueando avaliação dinâmica de scripts no build da aplicação. |
| Média | Métricas usavam dois acessos ao banco por evento, carregavam até 181 dias e exibiam comparação de 90 dias mesmo com retenção de 90. | Gravação e limitação em uma instrução SQL. Agregação diária na janela de retenção, comparativo indisponível a 90 dias e limites nos agrupamentos do CSV. |
| Média | O agrupador de requisições confiava em um cabeçalho de proxy também fora da Vercel e o contador seguia crescendo acima do limite. | Aceita IP validado apenas no ambiente Vercel, utiliza agrupamento compartilhado fora dele e satura na cota. Cota global para novas chamadas PageSpeed. |
| Média | O formulário podia informar sucesso depois que um UUID era reutilizado com outro conteúdo. | Identidade por tentativa lógica, idempotência para o mesmo conteúdo, erro de conflito para dados diferentes e criação atômica de contato, orçamento e contador. |
| Média | A duração absoluta da sessão administrativa não era verificada separadamente da renovação do token. | Expiração de oito horas a partir da autenticação, nova verificação do ID autorizado e encerramento protegido. Sessões anteriores sem marca temporal exigem novo login. |
| Média | O CRM consultava separadamente as observações de cada contato, e a exportação ignorava filtros e carregava a lista inteira. | Uma consulta para a página e as notas recentes. CSV filtrado limitado a 10.000 linhas. Alterações e exclusões registram auditoria somente sobre um contato efetivamente alterado. |
| Média | Uma prévia Vercel herdando a URL de produção podia oferecer metadados indexáveis e a variável direta do Drizzle vazia impedia o fallback para a URL principal. | Prévia Vercel com noindex e sitemap sem URLs públicas. O Drizzle ignora URL direta vazia. Guia detalha ambientes e credenciais. |
| Média | A transição entre temas podia deixar por instantes texto escuro sobre botão escuro. | Removida a transição de fundo nesse controle e adicionada verificação automatizada de contraste nos temas. |
| Baixa | Havia título editável da oferta que o site não consumia, ícones personalizados podiam resolver chaves herdadas e a prévia permitia submeter contatos reais. | Campo associado ao título exibido, consulta de ícone restrita a chaves próprias, contatos desativados na prévia. |
| Baixa | O menu compacto não voltava o foco ao fechar pelo teclado, a tela cheia do simulador dependia de uma API ausente em alguns navegadores, e o QR podia mostrar uma imagem anterior por instantes. | Escape com retorno de foco, alternativa de tela expandida e associação do QR ao valor atual. |
| Baixa | O Raio-X tratava relatório sem teste HTTPS como resultado negativo e um problema no banco como domínio inválido. | Mostra “sem dados” e diferencia indisponibilidade, domínio inválido e limite. Testada a resposta simulada com cache e teto diário. |

## Funcionalidade conferida

- **Landing Page e navegação.** Cabeçalho, âncoras, menu, modais, FAQ, filtros, temas e formulário. As ações comerciais da configuração padrão usam `https://wa.me/5513991052512`. O navegador validou a abertura do destino por meio de uma interceptação local do serviço externo.
- **CMS.** Foto e logotipo por URL HTTPS ou arquivo já hospedado. Textos, serviços, projetos, preços e promoção pelos campos administrativos. O fluxo percorre salvar, prévia e publicar sem alteração de código. Upload direto de imagem pelo painel exige um provedor de mídia e está fora da implementação atual.
- **CRM.** Pedido pela página, leitura autenticada, registro de observação, filtro, CSV e exclusão. Dados de teste ficam no banco transitório e não são incluídos no conteúdo público.
- **Digital Lab.** Simulador, diagnóstico, calculadora, link de WhatsApp e QR, cartão PNG, orçamento e Raio-X. Diagnósticos e cálculos são projeções identificadas na interface. A resposta de sucesso do PageSpeed foi testada com provedor simulado apenas na suíte, com mensagens reais de indisponibilidade testadas na aplicação sem configuração.
- **Arquitetura e dependências.** Next.js, Auth.js, Drizzle/Neon, Zod, React Hook Form, Recharts, QRCode, Motion, Lucide e as fontes são utilizados. Tailwind permanece como parte da stack e do reset CSS. Playwright, axe, Vitest, PGlite e Lighthouse são dependências de desenvolvimento. A migração inicial continua compatível e nenhuma mudança de schema foi necessária.
- **Segurança e privacidade.** Validação de entrada e escopo, SQL parametrizado, cabeçalhos de segurança, um único destino de busca externo para PageSpeed e proteção de exportação de fórmulas CSV. O bundle da página e o ZIP não recebem variáveis privadas. A CSP ainda usa scripts e estilos inline por compatibilidade com a renderização estática e pela composição visual. A API pública permanece sujeita a tráfego automatizado, e os contadores restringem o impacto sem autenticar o visitante.

## Resultado das verificações

- Instalação limpa por lockfile, ESLint, TypeScript, build de produção e conferência da migração Drizzle. O npm audit retornou zero alertas conhecidos, inclusive na árvore de produção.
- 29 testes Vitest e 13 testes Playwright passaram. O script de retenção foi executado num PostgreSQL local separado com registros vencidos e dentro do prazo nas três tabelas.
- Conferência visual em 320, 390, 768, 1024 e 1440 px, nos dois temas. Verificação de carregamento dos recursos e do modal sem erros de script ou ocorrências de CSP nos fluxos observados. O Axe não retornou violações nos escopos automatizados da landing e do simulador.
- A página da prévia foi reaberta após a suíte autenticada e apresentou o conteúdo comercial inicial, sem os registros de teste da publicação. O bundle estático não contém os marcadores de segredos usados nas suítes.

| Lighthouse local, build limpo | Desempenho | Acessibilidade | Boas práticas | SEO | LCP |
| --- | ---: | ---: | ---: | ---: | --- |
| Desktop | 100 | 100 | 100 | 66 | 0,4 s |
| Celular | 99 | 100 | 100 | 66 | 1,9 s |

A prévia privada impede a indexação. A nota de SEO inclui essa decisão. Os resultados de laboratório não medem o domínio final.

## Pendências reais antes da publicação

1. **Neon remoto.** Aplicar as migrações em branch de homologação com o papel correto, repetir o teste de 204 e consultar as linhas de visualização e clique no banco. Confirmar a rotina diária de retenção.
2. **GitHub OAuth.** Criar a OAuth App, autorizar um ID administrativo e testar o retorno do GitHub, as flags HTTPS do cookie e o bloqueio para outro usuário na Vercel. O teste local usou sessão assinada pelo Auth.js sem chamada ao GitHub real.
3. **Google PageSpeed Insights.** Ativar a API, instalar sua chave restrita e validar a cota e a resposta real em um domínio autorizado.
4. **Vercel.** Homologar, revisar erro e consumo do runtime, confirmar o domínio, sitemap e canonical e autorizar o deploy. A prévia privada fica fora da indexação. Nenhuma credencial foi publicada, nenhum serviço pago foi contratado, e nenhuma publicação de produção foi feita.
5. **Conteúdo comercial.** Configurar uma fotografia e os projetos autorizados, confirmar o prazo da promoção e conferir as imagens externas. O padrão usa placeholder de fotografia, portfólio sem projetos publicados e promoção sem data final.
6. **Operação.** Monitorar o custo do Pro, banco, transferências e executor de retenção. Para tráfego alto, medir as agregações PostgreSQL e revisar limites, observabilidade e controles de entrada. Lighthouse e axe automatizados cobrem parte da acessibilidade; valide também dispositivos reais e tecnologias assistivas.

As etapas, as origens e todas as variáveis estão em [Configuração e publicação](DEPLOYMENT.md).
