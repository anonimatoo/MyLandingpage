# Segurança e privacidade

O acesso administrativo exige GitHub OAuth e ID numérico explícito. O Auth.js cria cookies HttpOnly com SameSite e Secure na origem HTTPS. As sessões JWT expiram em até oito horas. Remover um ID da configuração desautoriza a conta quando o ambiente carrega a nova configuração. Proteja o GitHub com autenticação de dois fatores e restrinja a gestão das variáveis do projeto. Use chaves separadas por ambiente.

O servidor valida os dados com Zod e usa consultas parametrizadas via Drizzle. As APIs públicas validam a origem e limitam o tamanho do corpo. Contadores no PostgreSQL restringem requisições por janela. Na Vercel, o agrupamento usa um HMAC temporário derivado do endereço fornecido pelo proxy. No ambiente local sem proxy confiável, os pedidos compartilham um único contador por ação. Revise os limites conforme o tráfego. Campos de contato e texto livre passam por renderização textual do React. A exportação neutraliza prefixos interpretáveis como fórmula por planilhas.

O Raio-X valida a URL e os endereços DNS, chama apenas o endpoint oficial do Google e aplica timeout e cache. O servidor da CS não faz requisições HTTP ao domínio fornecido. O Google recebe a URL para produzir a análise. Aplique a chave específica de API e os limites da conta, e acompanhe falhas de quota. Imagens podem ser carregadas de caminhos estáticos e origens HTTPS autorizadas no CMS. Prefira origens controladas pela empresa. Não há endpoint de upload de arquivos.

A política de privacidade descreve a coleta. Eventos opcionais exigem consentimento no navegador. Preferências podem mudar no rodapé. O banco armazena eventos por até 90 dias quando a rotina diária de retenção estiver operacional. Restrinja o acesso às exportações do CRM a pessoas autorizadas e cuide do armazenamento dos arquivos baixados.

A CSP impede iframes e restringe conexões e fontes à própria origem. O projeto mantém scripts inline para hidratação estática do Next.js. Uma política com nonce exigiria revisão de arquitetura e renderização. Faça nova verificação de dependências antes de liberar atualizações.
