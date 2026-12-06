import {
  pgTable,
  text,
  uuid,
  integer,
  jsonb,
  timestamp,
  index,
  check,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import type { Site } from "../lib/content";

const time = (name: string) =>
  timestamp(name, { withTimezone: true }).defaultNow().notNull();
export const siteContent = pgTable(
  "site_content",
  {
    id: integer().primaryKey(),
    draft: jsonb().$type<Site>().notNull(),
    published: jsonb().$type<Site>(),
    updatedAt: time("updated_at"),
    revision: integer().default(1).notNull(),
  },
  (t) => [check("single_site", sql`${t.id}=1`)],
);
export const auditLogs = pgTable(
  "audit_logs",
  {
    id: uuid().defaultRandom().primaryKey(),
    actor: text().notNull(),
    action: text().notNull(),
    scope: text().notNull(),
    createdAt: time("created_at"),
  },
  (t) => [index("audit_date").on(t.createdAt)],
);
export const analyticsEvents = pgTable(
  "analytics_events",
  {
    id: uuid().primaryKey(),
    session: uuid().notNull(),
    visitor: uuid().notNull(),
    type: text().notNull(),
    element: text().notNull(),
    page: text().notNull(),
    source: text().notNull(),
    device: text().notNull(),
    utm: jsonb().$type<Record<string, string>>().notNull(),
    createdAt: time("created_at"),
  },
  (t) => [
    index("analytics_date").on(t.createdAt),
    index("analytics_type_date").on(t.type, t.createdAt),
    index("analytics_session").on(t.session),
  ],
);
export const leads = pgTable(
  "leads",
  {
    id: uuid().defaultRandom().primaryKey(),
    name: text().notNull(),
    company: text().default("").notNull(),
    phone: text().notNull(),
    email: text().default("").notNull(),
    interest: text().default("").notNull(),
    source: text().notNull(),
    status: text().default("Novo contato").notNull(),
    createdAt: time("created_at"),
  },
  (t) => [index("leads_status_date").on(t.status, t.createdAt)],
);
export const quotes = pgTable(
  "quote_requests",
  {
    id: uuid()
      .primaryKey()
      .references(() => leads.id, { onDelete: "cascade" }),
    message: text().notNull(),
    createdAt: time("created_at"),
  },
  (t) => [index("quotes_date").on(t.createdAt)],
);
export const notes = pgTable(
  "lead_notes",
  {
    id: uuid().defaultRandom().primaryKey(),
    lead: uuid()
      .notNull()
      .references(() => leads.id, { onDelete: "cascade" }),
    note: text().notNull(),
    createdAt: time("created_at"),
  },
  (t) => [index("notes_lead_date").on(t.lead, t.createdAt)],
);
export const rateBuckets = pgTable(
  "rate_buckets",
  {
    id: text().primaryKey(),
    count: integer().notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  },
  (t) => [index("rate_expiry").on(t.expiresAt)],
);
export const pageScans = pgTable(
  "page_scans",
  {
    id: text().primaryKey(),
    result: jsonb().notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  },
  (t) => [index("scans_expiry").on(t.expiresAt)],
);
