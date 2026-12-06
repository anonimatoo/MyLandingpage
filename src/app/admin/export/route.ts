import { desc, eq } from "drizzle-orm";
import { adminIdentity } from "@/auth";
import { db } from "@/db";
import { leads, quotes } from "@/db/schema";
import { analytics, localDate, period } from "@/lib/reports";
import { csv } from "@/lib/leads";
import { leadFilter } from "@/lib/crm";
export async function GET(req: Request) {
  if (!(await adminIdentity())) return new Response(null, { status: 401 });
  const client = db();
  if (!client) return new Response(null, { status: 503 });
  const params = new URL(req.url).searchParams,
    type = params.get("type");
  let rows: unknown[][];
  try {
    if (type === "analytics") {
      const report = await analytics(period(params.get("days") || undefined));
      if (!report) return new Response(null, { status: 503 });
      rows = [
        ["Dia", "Visualizações", "WhatsApp"],
        ...report.trend.map((r) => [r.day, r.views, r.whatsapp]),
        [],
        ["Evento", "Elemento", "Total"],
        ...report.groups.map((g) => [g.type, g.name, g.count]),
      ];
    } else if (type === "leads" || type === "quotes") {
      const query = client
        .select({ lead: leads, quote: quotes })
        .from(leads)
        .leftJoin(quotes, eq(leads.id, quotes.id))
        .where(
          leadFilter(
            type === "quotes",
            params.get("q") || undefined,
            params.get("status") || undefined,
          ),
        )
        .orderBy(desc(leads.createdAt), desc(leads.id))
        .limit(10001);
      const data = await query;
      if (data.length > 10000)
        return new Response(
          "Refine os filtros para exportar até 10.000 registros por vez.",
          { status: 422, headers: { "Cache-Control": "private, no-store" } },
        );
      rows = [
        [
          "Nome",
          "Empresa",
          "Telefone",
          "E-mail",
          "Interesse",
          "Origem",
          "Data",
          "Status",
          "Solicitação",
        ],
        ...data.map(({ lead: l, quote: q }) => [
          l.name,
          l.company,
          l.phone,
          l.email,
          l.interest,
          l.source,
          localDate(l.createdAt),
          l.status,
          q?.message,
        ]),
      ];
    } else return new Response(null, { status: 400 });
  } catch {
    return new Response(null, { status: 503 });
  }
  return new Response("\ufeff" + csv(rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="cs-${type}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
