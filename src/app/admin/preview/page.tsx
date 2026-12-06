import { redirect } from "next/navigation";
import { adminIdentity } from "@/auth";
import { db } from "@/db";
import Landing from "@/components/landing";
import { defaults, pageSchema, promotionLive } from "@/lib/content";
export const metadata = { robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";
export default async function Preview() {
  if (!(await adminIdentity())) redirect("/admin");
  const client = db();
  if (!client)
    return (
      <main className="policy">
        <p>Conecte o Neon para abrir a prévia do rascunho.</p>
      </main>
    );
  const row = await client.query.siteContent.findFirst().catch(() => undefined);
  if (!row)
    return (
      <main className="policy">
        <p>Salve o rascunho no painel antes de abrir a prévia.</p>
      </main>
    );
  const draft = pageSchema.safeParse(row?.draft);
  const site = draft.success ? draft.data : defaults;
  return <Landing site={site} promo={promotionLive(site.promotion)} preview />;
}
