import { pgTable, serial, text, integer, timestamp, index } from "drizzle-orm/pg-core";

export const urls = pgTable(
  "urls",
  {
    id: serial("id").primaryKey(),
    shortCode: text("short_code").notNull().unique(),
    originalUrl: text("original_url").notNull(),
    title: text("title"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    clicksCount: integer("clicks_count").default(0).notNull(),
  },
  (table) => [
    index("short_code_idx").on(table.shortCode),
  ]
);

export const clicks = pgTable(
  "clicks",
  {
    id: serial("id").primaryKey(),
    urlId: integer("url_id")
      .references(() => urls.id, { onDelete: "cascade" })
      .notNull(),
    clickedAt: timestamp("clicked_at").defaultNow().notNull(),
    referrer: text("referrer"),
    browser: text("browser"),
    device: text("device"),
    country: text("country"),
  },
  (table) => [
    index("url_id_idx").on(table.urlId),
  ]
);
