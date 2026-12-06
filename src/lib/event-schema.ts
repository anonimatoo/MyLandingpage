import { z } from "zod";
export const eventKinds = [
  "view",
  "click",
  "whatsapp",
  "quote_click",
  "promotion",
  "service",
  "project",
  "learn",
  "tool",
  "simulator_start",
  "simulator_complete",
  "diagnosis_complete",
  "quote",
  "budget_summary",
] as const;
const slug = z
  .string()
  .max(90)
  .regex(/^[\p{L}\p{N} ._-]*$/u);
export const analyticsEvent = z.object({
  id: z.uuid(),
  session: z.uuid(),
  visitor: z.uuid(),
  type: z.enum(eventKinds),
  element: slug,
  page: z.enum(["/", "/privacidade"]),
  source: z
    .string()
    .max(120)
    .regex(/^[a-z0-9.-]*$/i),
  device: z.enum(["smartphone", "tablet", "desktop"]),
  utm: z.object({
    utm_source: slug.optional(),
    utm_medium: slug.optional(),
    utm_campaign: slug.optional(),
  }),
});
