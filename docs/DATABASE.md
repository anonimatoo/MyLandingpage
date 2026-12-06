# Banco de dados Neon

Crie uma conta em [Neon](https://console.neon.tech/) e então um projeto PostgreSQL na região adequada para a aplicação. Use branches isoladas para desenvolvimento e homologação. No painel da branch correta, use **Connect** para obter uma URL pooled para `DATABASE_URL` e uma URL direta para `DATABASE_URL_UNPOOLED`. Salve as credenciais localmente em `.env.local` ou no cofre da hospedagem. Confira a branch, o papel e o banco antes de executar uma migração.

```bash
npm run db:generate
npm run db:migrate
```

A migração inicial, `drizzle/0000_initial.sql`, cria oito tabelas. O painel usa valores iniciais do código até salvar o primeiro rascunho. A primeira publicação cria a configuração pública no banco. Consulte a documentação do Neon para usar papéis distintos para desenvolvimento, migração e aplicação e para restringir acesso aos objetos do schema. O papel da aplicação precisa de permissões de leitura e escrita nas tabelas usadas pelo site.

| Tabela | Uso |
| --- | --- |
| `site_content` | Documento estruturado de rascunho e publicação, com controle de revisão |
| `audit_logs` | ID GitHub do administrador, ação, área e instante |
| `analytics_events` | Fonte de eventos, com ID único e índices por data, tipo e sessão |
| `leads` | Contatos voluntários e manuais, com status indexado |
| `quote_requests` e `lead_notes` | Pedidos e observações vinculados ao contato com exclusão em cascata |
| `rate_buckets` | Contadores atômicos com expiração |
| `page_scans` | Cache de análises, indexado por expiração |

As datas usam `timestamptz` e são apresentadas em `America/Sao_Paulo`. Valores comerciais usam centavos inteiros. A consulta analítica agrega resultados sob demanda a partir da mesma tabela. Sessões administrativas ficam em cookie JWT e não exigem tabela de credenciais.

Para evoluir o schema, altere `src/db/schema.ts`, gere a migração, inspecione o SQL em Git e aplique em uma branch de teste. Verifique o período de recuperação da branch e a cópia de segurança antes da migração de produção. Migrações do ambiente final fazem parte de uma operação supervisionada, fora do comando de build. Acompanhe o uso na seção de consumo do Neon. Teste a restauração em outra branch para evitar substituir dados em uso. [Documentação do Neon](https://neon.com/docs/introduction) · [Drizzle com Neon](https://orm.drizzle.team/docs/connect-neon)
