import { z } from "zod";
export const statuses = [
  "Novo contato",
  "Em atendimento",
  "Orçamento enviado",
  "Em negociação",
  "Projeto aprovado",
  "Em desenvolvimento",
  "Concluído",
  "Não convertido",
] as const;
const phone = z
  .string()
  .max(25)
  .regex(/^[+\d ().-]+$/)
  .transform((s) => s.replace(/\D/g, ""))
  .pipe(z.string().regex(/^[1-9]\d{7,14}$/));
const base = z.object({
  name: z.string().trim().min(2).max(120),
  phone,
  email: z.email().max(160).or(z.literal("")),
});
export const quoteSchema = base.extend({
  id: z.uuid(),
  message: z.string().trim().min(10).max(2000),
  website: z.literal(""),
  permission: z.literal("yes"),
});
export const leadSchema = base.extend({
  company: z.string().trim().max(120),
  interest: z.string().trim().max(120),
  status: z.enum(statuses),
});
export function csv(rows: unknown[][]) {
  return rows
    .map((row) =>
      row
        .map((value) => {
          const cell = String(value ?? "");
          return (
            '"' +
            (/^\s*[=+@-]|^[\t\r\n]/.test(cell) ? "'" : "") +
            cell.replaceAll('"', '""') +
            '"'
          );
        })
        .join(";"),
    )
    .join("\r\n");
}
