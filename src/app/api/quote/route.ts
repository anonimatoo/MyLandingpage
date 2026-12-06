import { sql } from "drizzle-orm";
import { db } from "@/db";
import { quoteSchema } from "@/lib/leads";
import { body, json, rateWindow, sameOrigin } from "@/lib/request";
export async function POST(req: Request) {
  if (!sameOrigin(req)) return json("Origem inválida.", 403);
  let data: unknown;
  try {
    data = await body(req);
  } catch {
    return json("Solicitação inválida.", 400);
  }
  const parsed = quoteSchema.safeParse(data);
  if (!parsed.success)
    return json(
      "Revise os dados de contato, o consentimento e a descrição.",
      400,
    );
  try {
    const client = db();
    const bucket = rateWindow(req, "quote", 3600_000);
    if (!client || !bucket)
      return json(
        "O formulário está indisponível. Envie seu pedido pelo WhatsApp.",
        503,
      );
    const { id, name, phone, email, message } = parsed.data;
    const result = await client.execute(sql`
      WITH seen AS (
        SELECT 1 FROM leads INNER JOIN quote_requests USING (id)
        WHERE id=${id}::uuid AND name=${name} AND phone=${phone} AND email=${email} AND message=${message}
      ), allowed AS (
        INSERT INTO rate_buckets (id,count,expires_at)
        SELECT ${bucket.id},1,${bucket.expiresAt.toISOString()}::timestamptz
        WHERE NOT EXISTS (SELECT 1 FROM seen)
        ON CONFLICT (id) DO UPDATE SET count=rate_buckets.count+1
        WHERE rate_buckets.count<5 RETURNING 1
      ), created AS (
        INSERT INTO leads (id,name,phone,email,source)
        SELECT ${id}::uuid,${name},${phone},${email},'Formulário do site' FROM allowed
        ON CONFLICT (id) DO NOTHING RETURNING id
      ), saved AS (
        INSERT INTO quote_requests (id,message) SELECT id,${message} FROM created RETURNING 1
      ) SELECT CASE
        WHEN EXISTS (SELECT 1 FROM seen) OR EXISTS (SELECT 1 FROM saved) THEN 'saved'
        WHEN EXISTS (SELECT 1 FROM allowed) THEN 'conflict'
        ELSE 'limited' END AS outcome`);
    if (result.rows[0]?.outcome === "limited")
      return json(
        "Limite atingido. Aguarde ou entre em contato pelo WhatsApp.",
        429,
      );
    if (result.rows[0]?.outcome === "conflict") {
      const existing = await client.execute(sql`
        SELECT 1 FROM leads INNER JOIN quote_requests USING (id)
        WHERE id=${id}::uuid AND name=${name} AND phone=${phone} AND email=${email} AND message=${message}`);
      if (!existing.rows.length)
        return json(
          "O identificador desta solicitação já foi usado. Atualize o formulário e tente novamente.",
          409,
        );
    }
    return json("Solicitação recebida.");
  } catch {
    return json(
      "O formulário está indisponível. Envie seu pedido pelo WhatsApp.",
      503,
    );
  }
}
