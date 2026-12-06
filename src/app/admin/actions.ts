"use server";
import { sql } from "drizzle-orm";
import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { adminIdentity, authReady, signIn, signOut } from "@/auth";
import { db } from "@/db";
import { auditLogs, leads, notes } from "@/db/schema";
import { pageSchema } from "@/lib/content";
import { leadSchema, statuses } from "@/lib/leads";
export async function login() {
  if (authReady()) await signIn("github", { redirectTo: "/admin" });
}
export async function logout() {
  if (await adminIdentity()) await signOut({ redirectTo: "/admin" });
}
export async function saveContent(
  raw: unknown,
  revision: number,
  publish: boolean,
) {
  const actor = await adminIdentity();
  const client = db();
  if (!actor || !client) return { error: "Acesso indisponível." };
  if (
    !Number.isSafeInteger(revision) ||
    revision < 0 ||
    typeof publish !== "boolean"
  )
    return { error: "Operação inválida." };
  const content = pageSchema.safeParse(raw);
  if (!content.success)
    return {
      error: content.error.issues
        .slice(0, 5)
        .map((i) => i.path.join(".") + " · " + i.message)
        .join(" | "),
    };
  const value = JSON.stringify(content.data);
  try {
    const count = await client.execute(sql`
   WITH changed AS (
    INSERT INTO site_content AS current (id,draft,published)
    SELECT 1,${value}::jsonb,CASE WHEN ${publish} THEN ${value}::jsonb ELSE NULL END
    WHERE ${revision}=0 OR EXISTS(SELECT 1 FROM site_content WHERE id=1 AND revision=${revision})
    ON CONFLICT(id) DO UPDATE SET draft=EXCLUDED.draft,
     published=CASE WHEN ${publish} THEN EXCLUDED.draft ELSE current.published END,
     revision=current.revision+1, updated_at=now()
    WHERE current.revision=${revision}
    RETURNING revision
   ), logged AS (
    INSERT INTO audit_logs(actor,action,scope) SELECT ${actor},${publish ? "Publicação" : "Rascunho salvo"},'CMS' FROM changed
   ) SELECT revision FROM changed`);
    const next = Number(count.rows[0]?.revision);
    if (!next)
      return {
        error:
          "Outro administrador atualizou o conteúdo. Recarregue o painel antes de editar novamente.",
      };
    revalidatePath("/admin/preview");
    if (publish) {
      revalidateTag("cs-site", { expire: 0 });
      revalidatePath("/");
    }
    return {
      revision: next,
      message: publish ? "Conteúdo publicado." : "Rascunho salvo.",
    };
  } catch {
    return { error: "Falha ao gravar no banco de dados." };
  }
}
const crmOperations = z.object({
  op: z.enum(["create", "edit", "status", "note", "delete"]),
  id: z.uuid().optional(),
  status: z.enum(statuses).optional(),
  note: z.string().trim().min(2).max(2000).optional(),
});
export async function crmMutation(form: FormData) {
  const actor = await adminIdentity(),
    client = db();
  if (!actor || !client) redirect("/admin");
  const raw = Object.fromEntries(form);
  const tab = raw.tab === "orcamentos" ? "orcamentos" : "clientes";
  const target = "/admin?tab=" + tab;
  const request = crmOperations.safeParse(raw);
  if (!request.success) redirect(target + "&result=erro");
  const { op, id, status, note } = request.data;
  try {
    async function updateWithLog(change: ReturnType<typeof sql>) {
      const result = await client!.execute(sql`
        WITH changed AS (${change})
        INSERT INTO audit_logs(actor,action,scope)
        SELECT ${actor},${op},'CRM' FROM changed RETURNING id
      `);
      if (!result.rows.length) throw new Error("Contato ausente");
    }
    const log = client
      .insert(auditLogs)
      .values({ actor, action: op, scope: "CRM" });
    if (op === "create" || op === "edit") {
      const data = leadSchema.parse(raw);
      if (op === "create")
        await client.batch([
          client.insert(leads).values({ ...data, source: "Registro manual" }),
          log,
        ]);
      else if (id)
        await updateWithLog(sql`
          UPDATE leads SET name=${data.name},company=${data.company},phone=${data.phone},
            email=${data.email},interest=${data.interest},status=${data.status}
          WHERE id=${id}::uuid RETURNING id`);
      else throw new Error("Contato ausente");
    } else if (id && op === "status" && status)
      await updateWithLog(
        sql`UPDATE leads SET status=${status} WHERE id=${id}::uuid RETURNING id`,
      );
    else if (id && op === "note" && note)
      await client.batch([
        client.insert(notes).values({ lead: id, note }),
        log,
      ]);
    else if (id && op === "delete" && form.get("confirm") === "yes")
      await updateWithLog(
        sql`DELETE FROM leads WHERE id=${id}::uuid RETURNING id`,
      );
    else throw new Error("Operação inválida");
  } catch {
    redirect(target + "&result=erro");
  }
  revalidatePath("/admin");
  redirect(target + "&result=ok");
}
