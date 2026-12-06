import Link from "next/link";
import { desc, eq, sql } from "drizzle-orm";
import { ArrowLeft, ArrowUpRight, GitFork, LockKeyhole } from "lucide-react";
import { adminIdentity, authReady } from "@/auth";
import { db } from "@/db";
import { auditLogs, leads, notes, quotes } from "@/db/schema";
import { defaults, pageSchema, wa } from "@/lib/content";
import { analytics, localDate, period } from "@/lib/reports";
import { statuses } from "@/lib/leads";
import { leadFilter } from "@/lib/crm";
import Editor from "@/components/editor";
import AdminCharts from "@/components/admin-charts";
import { crmMutation, login, logout } from "./actions";
export const metadata = {
  title: "CS Control Center",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";
const tabs = [
  ["dashboard", "Dashboard"],
  ["analytics", "Analytics"],
  ["visitantes", "Visitantes"],
  ["cliques", "Cliques"],
  ["servicos", "Serviços"],
  ["portfolio", "Portfólio"],
  ["promocoes", "Promoções"],
  ["clientes", "Clientes"],
  ["orcamentos", "Solicitações de orçamento"],
  ["ferramentas", "Ferramentas"],
  ["modelos", "Modelos de Landing Pages"],
  ["editor", "Editor da página"],
  ["identidade", "Identidade visual"],
  ["configuracoes", "Configurações"],
  ["seguranca", "Segurança"],
  ["historico", "Histórico de alterações"],
];
type Params = Record<string, string | undefined>;

async function Metrics({ tab, days }: { tab: string; days: number }) {
  const report = await analytics(days);
  if (!report) return <p>Conecte o Neon para consultar métricas.</p>;
  const items =
    tab === "visitantes"
      ? [
          ["Sessões estimadas", report.sessions],
          ["Visitantes estimados", report.visitors],
          ["Visualizações", report.views],
        ]
      : tab === "cliques"
        ? [
            ["Cliques registrados", report.clicks],
            ["Cliques no WhatsApp", report.whatsapp],
            ["Cliques na promoção", report.promotion_clicks],
            ["Cliques em orçamento", report.quote_clicks],
          ]
        : [
            ["Visualizações de hoje", report.today],
            ["Últimos sete dias", report.week],
            ["Mês atual", report.month],
            ["Sessões estimadas", report.sessions],
            ["Visitantes estimados", report.visitors],
            ["Cliques registrados", report.clicks],
            ["Cliques no WhatsApp", report.whatsapp],
            ["Cliques na promoção", report.promotion_clicks],
            ["Cliques em orçamento", report.quote_clicks],
            [
              "Cliques no WhatsApp por visualização",
              report.views
                ? ((100 * report.whatsapp) / report.views).toFixed(1) + "%"
                : "—",
            ],
            ["Solicitações de orçamento", report.quotes],
            ["Visualizações no período", report.views],
            [
              "Período anterior",
              report.previous ?? "Indisponível pela retenção",
            ],
            [
              "Variação",
              report.previous
                ? (
                    ((report.views - report.previous) * 100) /
                    report.previous
                  ).toFixed(1) + "%"
                : "—",
            ],
          ];
  return (
    <>
      <div className="button-row">
        {[7, 30, 90].map((n) => (
          <Link
            key={n}
            className="chip"
            aria-pressed={n === days}
            href={`/admin?tab=${tab}&days=${n}`}
          >
            {n} dias
          </Link>
        ))}
        <a
          className="button secondary"
          href={`/admin/export?type=analytics&days=${days}`}
        >
          Exportar CSV
        </a>
      </div>
      <div className="stats">
        {items.map(([label, value]) => (
          <div key={label}>
            <small>{label}</small>
            <b>{value}</b>
          </div>
        ))}
      </div>
      {!report.groups.length && (
        <p className="panel">
          Ainda não há interações registradas neste período.
        </p>
      )}
      <AdminCharts
        trend={report.trend}
        sources={report.groups.filter((g) => g.type === "view").slice(0, 5)}
      />
      {[
        ["service", "Serviços mais acessados"],
        ["tool", "Ferramentas mais utilizadas"],
        ["project", "Projetos mais visualizados"],
        ["whatsapp", "Cliques no WhatsApp por elemento"],
      ].map(([key, title]) => (
        <section className="panel" key={key}>
          <h3>{title}</h3>
          {report.groups.some((g) => g.type === key) ? (
            <ul>
              {report.groups
                .filter((g) => g.type === key)
                .slice(0, 10)
                .map((g) => (
                  <li key={g.name}>
                    {g.name} · {g.count}
                  </li>
                ))}
            </ul>
          ) : (
            <p className="help">Nenhum evento no período.</p>
          )}
        </section>
      ))}
    </>
  );
}

async function Clients({
  params,
  onlyQuotes,
}: {
  params: Params;
  onlyQuotes: boolean;
}) {
  const client = db();
  if (!client) return null;
  const num = Math.max(
    1,
    Math.min(10000, Number.parseInt(params.p || "1") || 1),
  );
  const query = params.q?.slice(0, 100).trim();
  const status = statuses.find((x) => x === params.status);
  const recentNotes = client
    .select({ id: notes.id, note: notes.note, createdAt: notes.createdAt })
    .from(notes)
    .where(eq(notes.lead, leads.id))
    .orderBy(desc(notes.createdAt), desc(notes.id))
    .limit(10)
    .as("recent_notes");
  const history = client
    .select({
      items: sql<
        { id: string; note: string; createdAt: string }[]
      >`coalesce(json_agg(json_build_object('id', ${recentNotes.id}, 'note', ${recentNotes.note}, 'createdAt', ${recentNotes.createdAt}) ORDER BY ${recentNotes.createdAt} DESC, ${recentNotes.id} DESC), '[]'::json)`.as(
        "items",
      ),
    })
    .from(recentNotes)
    .as("note_history");
  const rows = await client
    .select({ lead: leads, quote: quotes, history: history.items })
    .from(leads)
    .leftJoin(quotes, eq(leads.id, quotes.id))
    .leftJoinLateral(history, sql`true`)
    .where(leadFilter(onlyQuotes, query, status))
    .orderBy(desc(leads.createdAt), desc(leads.id))
    .limit(21)
    .offset((num - 1) * 20);
  function navTo(p: number) {
    return (
      "/admin?" +
      new URLSearchParams({
        tab: onlyQuotes ? "orcamentos" : "clientes",
        p: String(p),
        q: query || "",
        status: status || "",
      })
    );
  }
  return (
    <>
      {params.result && (
        <p role="status" className="flash" data-error={params.result !== "ok"}>
          {params.result === "ok"
            ? "Alteração registrada."
            : "Não foi possível salvar. Revise os campos."}
        </p>
      )}
      <form className="panel form-grid">
        <input
          type="hidden"
          name="tab"
          value={onlyQuotes ? "orcamentos" : "clientes"}
        />
        <label>
          Buscar por nome, empresa ou telefone
          <input name="q" defaultValue={query} maxLength={100} />
        </label>
        <label>
          Status
          <select name="status" defaultValue={status || ""}>
            <option value="">Todos os status</option>
            {statuses.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <div className="button-row wide">
          <button className="button secondary">Filtrar</button>
          <a
            className="button secondary"
            href={
              "/admin/export?" +
              new URLSearchParams({
                type: onlyQuotes ? "quotes" : "leads",
                q: query || "",
                status: status || "",
              })
            }
          >
            Exportar CSV
          </a>
        </div>
      </form>
      {!onlyQuotes && (
        <details className="panel">
          <summary>Cadastrar contato</summary>
          <form action={crmMutation} className="form-grid">
            <input type="hidden" name="op" value="create" />
            <label>
              Nome
              <input name="name" required maxLength={120} />
            </label>
            <label>
              Empresa
              <input name="company" maxLength={120} />
            </label>
            <label>
              Telefone
              <input name="phone" type="tel" required maxLength={25} />
            </label>
            <label>
              E-mail
              <input name="email" type="email" maxLength={160} />
            </label>
            <label>
              Serviço de interesse
              <input name="interest" maxLength={120} />
            </label>
            <label>
              Status
              <select name="status">
                {statuses.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <button className="button primary">Cadastrar</button>
          </form>
        </details>
      )}
      {rows.length === 0 && <p className="panel">Nenhum contato encontrado.</p>}
      {rows.slice(0, 20).map(({ lead, quote, history }) => {
        return (
          <details className="panel" key={lead.id}>
            <summary>
              {lead.name} · {lead.status} · {localDate(lead.createdAt)}
            </summary>
            <p>{lead.source}</p>
            {quote && <blockquote>{quote.message}</blockquote>}
            <form action={crmMutation} className="form-grid">
              <input
                type="hidden"
                name="tab"
                value={onlyQuotes ? "orcamentos" : "clientes"}
              />
              <input type="hidden" name="op" value="edit" />
              <input type="hidden" name="id" value={lead.id} />
              <label>
                Nome
                <input
                  name="name"
                  defaultValue={lead.name}
                  required
                  maxLength={120}
                />
              </label>
              <label>
                Empresa
                <input
                  name="company"
                  defaultValue={lead.company}
                  maxLength={120}
                />
              </label>
              <label>
                Telefone
                <input
                  name="phone"
                  type="tel"
                  defaultValue={lead.phone}
                  required
                  maxLength={25}
                />
              </label>
              <label>
                E-mail
                <input
                  name="email"
                  type="email"
                  defaultValue={lead.email}
                  maxLength={160}
                />
              </label>
              <label>
                Serviço de interesse
                <input
                  name="interest"
                  defaultValue={lead.interest}
                  maxLength={120}
                />
              </label>
              <label>
                Status
                <select name="status" defaultValue={lead.status}>
                  {statuses.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
              <div className="button-row wide">
                <button className="button secondary">Salvar contato</button>
                <a
                  className="text-button"
                  href={wa(lead.phone, "Olá, falo pela CS Soluções Digitais.")}
                  target="_blank"
                  rel="noreferrer"
                >
                  Abrir WhatsApp <ArrowUpRight size={15} />
                </a>
              </div>
            </form>
            <form action={crmMutation}>
              <input
                type="hidden"
                name="tab"
                value={onlyQuotes ? "orcamentos" : "clientes"}
              />
              <input type="hidden" name="op" value="note" />
              <input type="hidden" name="id" value={lead.id} />
              <label>
                Observação
                <textarea name="note" minLength={2} maxLength={2000} required />
              </label>
              <button className="button secondary">Registrar observação</button>
            </form>
            {Boolean(history?.length) && (
              <ul>
                {history?.map((n) => (
                  <li key={n.id}>
                    {localDate(new Date(n.createdAt))} · {n.note}
                  </li>
                ))}
              </ul>
            )}
            <form action={crmMutation}>
              <input
                type="hidden"
                name="tab"
                value={onlyQuotes ? "orcamentos" : "clientes"}
              />
              <input type="hidden" name="op" value="delete" />
              <input type="hidden" name="id" value={lead.id} />
              <label className="check">
                <input type="checkbox" name="confirm" value="yes" required />{" "}
                Confirmo a exclusão deste contato, suas observações e seu
                orçamento.
              </label>
              <button className="button secondary">Excluir contato</button>
            </form>
          </details>
        );
      })}
      <div className="button-row">
        {num > 1 && (
          <Link className="button secondary" href={navTo(num - 1)}>
            Anterior
          </Link>
        )}
        {rows.length > 20 && (
          <Link className="button secondary" href={navTo(num + 1)}>
            Próxima página
          </Link>
        )}
      </div>
    </>
  );
}
async function History({ number }: { number: number }) {
  const client = db();
  const rows =
    (await client?.query.auditLogs.findMany({
      orderBy: desc(auditLogs.createdAt),
      limit: 31,
      offset: (number - 1) * 30,
    })) || [];
  return (
    <section className="panel table-wrap">
      {rows.length ? (
        <table>
          <thead>
            <tr>
              <th>Data e hora</th>
              <th>Administrador</th>
              <th>Ação</th>
              <th>Área</th>
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, 30).map((row) => (
              <tr key={row.id}>
                <td>{localDate(row.createdAt)}</td>
                <td>{row.actor}</td>
                <td>{row.action}</td>
                <td>{row.scope}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p>Nenhuma alteração registrada.</p>
      )}
      <div className="button-row">
        {number > 1 && (
          <Link
            className="button secondary"
            href={`/admin?tab=historico&p=${number - 1}`}
          >
            Anterior
          </Link>
        )}
        {rows.length > 30 && (
          <Link
            className="button secondary"
            href={`/admin?tab=historico&p=${number + 1}`}
          >
            Próxima página
          </Link>
        )}
      </div>
    </section>
  );
}
export default async function Admin({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params: Params = Object.fromEntries(
    Object.entries(await searchParams).map(([key, value]) => [
      key,
      Array.isArray(value) ? value[0] : value,
    ]),
  );
  const admin = await adminIdentity();
  if (!admin)
    return (
      <main className="container">
        <section className="panel admin-login">
          <span className="tile-icon">
            <LockKeyhole size={23} />
          </span>
          <h1>CS Control Center</h1>
          <p>
            {authReady()
              ? "Entre com uma conta GitHub autorizada para acessar o painel."
              : "O acesso administrativo depende da configuração do GitHub OAuth."}
          </p>
          {params.error && (
            <p role="alert">
              A conta informada não foi autorizada ou a autenticação falhou.
            </p>
          )}
          {authReady() && (
            <form action={login}>
              <button className="button primary">
                <GitFork size={18} /> Entrar com GitHub
              </button>
            </form>
          )}
          <Link href="/" className="text-button">
            <ArrowLeft size={16} /> Voltar ao site
          </Link>
        </section>
      </main>
    );
  const [tab, title] = tabs.find(([key]) => key === params.tab) || tabs[0];
  const client = db();
  async function content() {
    if (!client)
      return (
        <p className="panel">
          Configure o Neon e aplique as migrações para usar o painel.
        </p>
      );
    if (tab === "seguranca")
      return (
        <div className="panel">
          <p>Identidade GitHub autorizada · {admin}</p>
          <p>
            As contas administrativas são configuradas por identificador do
            GitHub. As sessões expiram em até oito horas.
          </p>
        </div>
      );
    if (["dashboard", "analytics", "visitantes", "cliques"].includes(tab))
      return Metrics({ tab, days: period(params.days) });
    if (tab === "clientes" || tab === "orcamentos")
      return Clients({ params, onlyQuotes: tab === "orcamentos" });
    if (tab === "historico")
      return History({
        number: Math.max(
          1,
          Math.min(10000, Number.parseInt(params.p || "1") || 1),
        ),
      });
    const current = await client.query.siteContent.findFirst();
    const parsed = pageSchema.safeParse(current?.draft);
    return (
      <Editor
        key={tab}
        initial={parsed.success ? parsed.data : defaults}
        initialRevision={current?.revision || 0}
        tab={tab}
      />
    );
  }
  const component = await content().catch(() => (
    <p className="panel">
      Dados indisponíveis. Confira a conexão com o Neon e as migrações.
    </p>
  ));
  return (
    <main className="container admin-wrap">
      <div className="admin-top">
        <div>
          <p className="eyebrow">
            <span /> Administração
          </p>
          <h1>CS Control Center</h1>
        </div>
        <div className="button-row">
          <Link className="button secondary" href="/">
            Abrir site <ArrowUpRight size={16} />
          </Link>
          <form action={logout}>
            <button className="button secondary">Sair</button>
          </form>
        </div>
      </div>
      <div className="admin-shell">
        <nav className="panel admin-nav" aria-label="Menu administrativo">
          {tabs.map(([key, label]) => (
            <Link
              key={key}
              href={"/admin?tab=" + key}
              aria-current={tab === key ? "page" : undefined}
            >
              {label}
            </Link>
          ))}
        </nav>
        <div className="admin-main">
          <h2>{title}</h2>
          {component}
        </div>
      </div>
    </main>
  );
}
