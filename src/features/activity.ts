export interface ActivityEntry {
  /** Empty when the system did it, for example a planned publication. */
  userId: string | null | undefined;
  action: string;
  targetType?: string | undefined;
  targetId?: string | undefined;
  /** Short facts only. Never secrets and never the text of an inquiry. */
  detail?: string | undefined;
}

export interface ActivityRow {
  id: string;
  user_id: string | null;
  action: string;
  target_type: string | null;
  target_id: string | null;
  detail: string | null;
  created_at: string;
}

/** Writes one line in the activity record. A failure never stops the change. */
export async function recordActivity(
  db: D1Database,
  entry: ActivityEntry,
): Promise<void> {
  try {
    await db
      .prepare(
        `INSERT INTO rc_activity (id, user_id, action, target_type, target_id, detail)
         VALUES (?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        crypto.randomUUID(),
        entry.userId ?? null,
        entry.action,
        entry.targetType ?? null,
        entry.targetId ?? null,
        entry.detail?.slice(0, 500) ?? null,
      )
      .run();
    // Lines are kept for 12 months.
    if (entry.action === "user.signed_in") {
      await db
        .prepare(
          `DELETE FROM rc_activity
           WHERE created_at < strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-12 months')`,
        )
        .run();
    }
  } catch (error) {
    console.error("The activity record could not be written", error);
  }
}

export async function listActivity(
  db: D1Database,
  { page = 1, size = 50 }: { page?: number; size?: number },
): Promise<{ items: ActivityRow[]; more: boolean }> {
  const { results } = await db
    .prepare(
      "SELECT * FROM rc_activity ORDER BY created_at DESC, rowid DESC LIMIT ? OFFSET ?",
    )
    .bind(size + 1, (page - 1) * size)
    .all<ActivityRow>();
  return { items: results.slice(0, size), more: results.length > size };
}

type Described = Pick<ActivityEntry, "action" | "targetType" | "targetId">;

/**
 * Names a change that EmDash does not announce to plugins. Content is recorded
 * in admin/plugin.ts. The path is the part after /_emdash/api.
 */
export function describeRequest(
  method: string,
  path: string,
): Described | null {
  if (["GET", "HEAD", "OPTIONS"].includes(method)) return null;
  const [area, second, third, fourth] = path.split("/").slice(1);
  const removed = method === "DELETE";
  const about = (
    action: string,
    targetType: string,
    targetId?: string,
  ): Described => ({ action, targetType, targetId });

  switch (area) {
    case "auth":
      if (path === "/auth/passkey/verify")
        return about("user.signed_in", "user");
      if (path === "/auth/invite") return about("user.invited", "user");
      if (path === "/auth/invite/complete") return about("user.joined", "user");
      if (path === "/auth/passkey/register/verify") {
        return about("passkey.added", "passkey");
      }
      if (second === "passkey" && removed) {
        return about("passkey.removed", "passkey", third);
      }
      return null;
    case "admin": {
      if (second !== "users")
        return about("settings.changed", "settings", second);
      const actions: Record<string, string> = {
        disable: "user.disabled",
        enable: "user.enabled",
        "send-recovery": "user.recovery_sent",
      };
      return about(actions[fourth ?? ""] ?? "user.changed", "user", third);
    }
    case "settings":
      return about("settings.changed", "settings", second ?? "general");
    case "menus":
      return about(
        removed && !third ? "menu.deleted" : "menu.changed",
        "menu",
        second,
      );
    case "taxonomies":
      return about(
        removed ? "category.deleted" : "category.changed",
        "category",
        second,
      );
    case "schema":
      return about("structure.changed", "structure", second);
    case "media":
      return removed && second
        ? about("file.deleted", "file", second === "folders" ? third : second)
        : null;
    default:
      return null;
  }
}
