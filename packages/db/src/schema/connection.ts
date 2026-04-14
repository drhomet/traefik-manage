import { relations } from "drizzle-orm";
import { sqliteTable, text, integer, index } from "drizzle-orm/sqlite-core";
import { space } from "./auth";

const id = () =>
  text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID());

const timestamp = (name: string) => integer(name, { mode: "timestamp" });
const timestampNow = (name: string) =>
  timestamp(name).$defaultFn(() => new Date());

/** Per-org connection settings for a Traefik instance */
export const connectionSettings = sqliteTable(
  "connection_settings",
  {
    id: id(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => space.id, { onDelete: "cascade" })
      .unique(),
    traefikApiUrl: text("traefik_api_url"),
    configDirPath: text("config_dir_path"),
    updatedAt: timestampNow("updated_at")
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("connection_settings_org_idx").on(table.organizationId),
  ],
);

/** Registered daemon hosts that report Docker container info */
export const daemonHost = sqliteTable(
  "daemon_host",
  {
    id: id(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => space.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    hostUrl: text("host_url").notNull(),
    lastSeenAt: timestamp("last_seen_at"),
    createdAt: timestampNow("created_at").notNull(),
  },
  (table) => [
    index("daemon_host_org_idx").on(table.organizationId),
  ],
);

export const connectionSettingsRelations = relations(connectionSettings, ({ one }) => ({
  space: one(space, {
    fields: [connectionSettings.organizationId],
    references: [space.id],
  }),
}));

export const daemonHostRelations = relations(daemonHost, ({ one }) => ({
  space: one(space, {
    fields: [daemonHost.organizationId],
    references: [space.id],
  }),
}));
