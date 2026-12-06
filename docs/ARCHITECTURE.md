# Arquitetura

O Next.js com App Router renderiza a página pública com geração inicial e revalidação em até 60 segundos. O conteúdo vem de um documento JSONB versionado no Neon, com valores iniciais validados por Zod. O documento agrupa itens que são lidos e publicados juntos. A ordem editorial corresponde à ordem de cada lista. O portfólio prioriza os destaques e mantém a ordem cadastrada entre projetos de mesma prioridade. CRM, eventos, auditoria e limites têm tabelas próprias.

O painel em `/admin` usa Auth.js, GitHub OAuth e sessões JWT. A autorização do servidor confere a lista atual de IDs a cada operação administrativa. Route Handlers recebem eventos, contatos voluntários e solicitações do PageSpeed. Server Actions administram o conteúdo e o CRM. O cliente usa React, TypeScript, Tailwind, CSS, Motion, Lucide, Recharts, React Hook Form, Zod e QRCode. O Digital Lab é carregado ao abrir uma ferramenta. Fontes Inter e Manrope são servidas pela aplicação.

A visualização pública inicial independe de autenticação. O site usa o conteúdo inicial quando o banco está indisponível, e as APIs exibem estado indisponível quando a gravação ou integração falha. A chamada ao WhatsApp ocorre por link HTTPS com texto codificado e segue mesmo quando o registro de métricas falha.

| Caminho | Responsabilidade |
| --- | --- |
| `src/app` | Rotas, autenticação HTTP, ações, SEO e privacidade |
| `src/components` | Landing Page, ferramentas, editor e gráficos |
| `src/lib` | Tipos, critérios de negócio, compartilhamento e relatórios |
| `src/db` e `drizzle` | Schema, transporte PostgreSQL, migração e metadados |
| `public/images` | Logotipo vetorial e composição visual de dispositivos em WebP |
| `tests` e `.github/workflows` | Testes automatizados locais e integração contínua |
