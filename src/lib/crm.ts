import { and, eq, ilike, or } from "drizzle-orm";
import { leads, quotes } from "@/db/schema";
import { statuses } from "./leads";

export function leadFilter(
  onlyQuotes: boolean,
  search?: string,
  requestedStatus?: string,
) {
  const status = statuses.find((item) => item === requestedStatus);
  const query = search?.trim().slice(0, 100);
  const pattern = query
    ? "%" + query.replace(/[\\%_]/g, "\\$&") + "%"
    : undefined;
  return and(
    status ? eq(leads.status, status) : undefined,
    onlyQuotes ? eq(leads.id, quotes.id) : undefined,
    pattern
      ? or(
          ilike(leads.name, pattern),
          ilike(leads.company, pattern),
          ilike(leads.phone, pattern),
        )
      : undefined,
  );
}
