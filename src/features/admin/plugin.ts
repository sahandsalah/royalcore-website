import { z } from "astro/zod";
import {
  ContentSaveRejectedError,
  definePlugin,
  PluginRouteError,
  type ContentPolicyDecision,
  type ContentPolicyEvent,
  type PluginRoute,
} from "emdash";
import { listActivity, recordActivity } from "../activity";
import {
  cleanContact,
  CONTACT_SETTING,
  PLUGIN_ID,
  type ContactDetails,
} from "../contact";
import { database, siteMode } from "../environment";
import {
  changeInquiry,
  countInquiries,
  deleteInquiry,
  INQUIRY_KINDS,
  INQUIRY_STATUSES,
  listInquiries,
} from "../inquiries";
import { checkPlans, describePlans, newlyApproved } from "../prices";
import { COLLECTIONS, isHidden, readContent, summarize } from "../readiness";

const ADMINISTRATOR = 50;
// EmDash checks these on the server before a route runs.
const ONLY_ADMINISTRATOR = "settings:manage";
const EDITOR = "content:edit_any";

const page = z.coerce.number().int().min(1).max(10_000).default(1);
const id = z.string().min(1).max(100);
const oneOf = <T extends readonly [string, ...string[]]>(values: T) =>
  z.preprocess((value) => value || undefined, z.enum(values).optional());

/** Gives the handler the type that `input` checks. */
const route = <Input>(definition: PluginRoute<Input>) => definition;

const PRICE_ROLE_MESSAGE = "Only an administrator can approve prices.";

/** Price plans of a product as they were saved last, in every version. */
async function savedPlans(productId: string): Promise<unknown[]> {
  const { results } = await database()
    .prepare(
      `SELECT c.price_plans AS live, json_extract(r.data, '$.price_plans') AS draft
       FROM ec_products c LEFT JOIN revisions r ON r.id = c.draft_revision_id
       WHERE c.translation_group =
         (SELECT translation_group FROM ec_products WHERE id = ?)`,
    )
    .bind(productId)
    .all<{ live: string | null; draft: string | null }>();
  return results.flatMap(({ live, draft }) =>
    [live, draft].flatMap((text) => (text ? JSON.parse(text) : [])),
  );
}

async function checkPublication(
  event: ContentPolicyEvent,
): Promise<ContentPolicyDecision> {
  const data = (event.content["data"] ?? {}) as Record<string, unknown>;
  if (isHidden(data, siteMode())) {
    return {
      cancel: true,
      reason:
        "This is marked as a placeholder. Replace it with real content and switch the mark off before you publish it.",
    };
  }
  if (event.collection !== "products") return;
  const problem = checkPlans(data["price_plans"]);
  if (problem) return { cancel: true, reason: problem };
  if (event.actor && event.actor.role < ADMINISTRATOR) {
    // Prices that visitors already see in any language count as approved.
    const { results } = await database()
      .prepare(
        `SELECT live.price_plans FROM ec_products live
         JOIN ec_products this ON this.translation_group = live.translation_group
         WHERE this.id = ? AND live.status = 'published'
           AND live.deleted_at IS NULL AND live.price_plans IS NOT NULL`,
      )
      .bind(String(event.content["id"]))
      .all<{ price_plans: string }>();
    const known = results.flatMap((row) => JSON.parse(row.price_plans));
    if (newlyApproved(known, data["price_plans"])) {
      return { cancel: true, reason: PRICE_ROLE_MESSAGE };
    }
  }
}

/** Records the approved prices when they are not the ones recorded last. */
async function recordPrices(productId: string, userId: string | undefined) {
  const db = database();
  const row = await db
    .prepare(
      `SELECT translation_group, price_plans,
         (SELECT detail FROM rc_activity
          WHERE target_type = 'prices' AND target_id = p.translation_group
          ORDER BY created_at DESC, rowid DESC LIMIT 1) AS recorded
       FROM ec_products p WHERE id = ?`,
    )
    .bind(productId)
    .first<{
      translation_group: string;
      price_plans: string | null;
      recorded: string | null;
    }>();
  if (!row) return;
  const detail = describePlans(JSON.parse(row.price_plans ?? "[]")).slice(
    0,
    500,
  );
  if (detail === (row.recorded ?? describePlans([]))) return;
  await recordActivity(db, {
    userId,
    action: "price.changed",
    targetType: "prices",
    targetId: row.translation_group,
    detail,
  });
}

/** Records a change of content with its title. */
function contentRecorder(action: string) {
  return async (event: {
    content: Record<string, unknown>;
    collection: string;
    actor?: { id: string } | undefined;
  }) => {
    const { content, collection, actor } = event;
    const data = (content["data"] ?? content) as Record<string, unknown>;
    await recordActivity(database(), {
      userId: actor?.id,
      action: `content.${action}`,
      targetType: collection,
      targetId: String(content["id"]),
      detail: [data["title"], content["locale"]].filter(Boolean).join(", "),
    });
  };
}

async function titleInTrash(collection: string, contentId: string) {
  if (!(collection in COLLECTIONS)) return;
  const row = await database()
    .prepare(`SELECT title, locale FROM ec_${collection} WHERE id = ?`)
    .bind(contentId)
    .first<{ title: string; locale: string }>();
  return row ? `${row.title}, ${row.locale}` : undefined;
}

const recordPublished = contentRecorder("published");

export function createPlugin() {
  return definePlugin({
    id: PLUGIN_ID,
    version: "1.0.0",
    capabilities: [
      "content:read",
      "content:write",
      "hooks.content-policy:register",
    ],

    hooks: {
      "content:beforeSave": {
        errorPolicy: "abort",
        handler: async (event) => {
          if (event.collection !== "products") return;
          const plans = event.content["price_plans"];
          const problem = checkPlans(plans);
          if (problem) throw new ContentSaveRejectedError(problem);

          if (!event.actor || event.actor.role >= ADMINISTRATOR) return;
          const source = event.isNew ? event.translationOf : event.id;
          const known = source ? await savedPlans(source) : [];
          if (newlyApproved(known, plans)) {
            throw new ContentSaveRejectedError(PRICE_ROLE_MESSAGE);
          }
        },
      },
      "content:beforePublish": checkPublication,
      "content:beforeSchedule": checkPublication,
      "content:afterPublish": async (event) => {
        await recordPublished(event);
        if (event.collection === "products") {
          await recordPrices(String(event.content["id"]), event.actor?.id);
        }
      },
      "content:afterUnpublish": contentRecorder("taken_down"),
      "content:afterSchedule": contentRecorder("scheduled"),
      "content:afterRestore": contentRecorder("restored"),
      "content:afterDelete": async (event) =>
        recordActivity(database(), {
          userId: event.actor?.id,
          action: event.permanent
            ? "content.deleted_forever"
            : "content.deleted",
          targetType: event.collection,
          targetId: event.id,
          detail: event.permanent
            ? undefined
            : await titleInTrash(event.collection, event.id),
        }),
    },

    routes: {
      "inquiries/list": route({
        permission: ONLY_ADMINISTRATOR,
        methods: ["GET"],
        input: z.object({
          page,
          status: oneOf(INQUIRY_STATUSES),
          kind: oneOf(INQUIRY_KINDS),
          search: z.string().max(100).optional(),
        }),
        handler: async ({ input }) => {
          const [list, counts] = await Promise.all([
            listInquiries(database(), input),
            countInquiries(database()),
          ]);
          return { ...list, ...counts };
        },
      }),
      "inquiries/change": route({
        permission: ONLY_ADMINISTRATOR,
        methods: ["POST"],
        input: z.object({
          id,
          status: z.enum(INQUIRY_STATUSES).optional(),
          admin_note: z.string().max(5000).optional(),
        }),
        handler: async ({ input }) => {
          if (!(await changeInquiry(database(), input.id, input))) {
            throw PluginRouteError.notFound("This inquiry was deleted.");
          }
          return { ok: true };
        },
      }),
      "inquiries/delete": route({
        permission: ONLY_ADMINISTRATOR,
        methods: ["POST"],
        input: z.object({ id }),
        handler: async ({ input, user }) => {
          if (!(await deleteInquiry(database(), input.id))) {
            throw PluginRouteError.notFound("This inquiry was deleted.");
          }
          await recordActivity(database(), {
            userId: user?.id,
            action: "inquiry.deleted",
            targetType: "inquiry",
            targetId: input.id,
          });
          return { ok: true };
        },
      }),
      readiness: route({
        permission: EDITOR,
        methods: ["GET"],
        handler: async () => ({
          items: summarize(await readContent(database())),
        }),
      }),
      "activity/list": route({
        permission: ONLY_ADMINISTRATOR,
        methods: ["GET"],
        input: z.object({
          page,
          size: z.coerce.number().int().min(1).max(50).default(50),
        }),
        handler: async ({ input }) => {
          const { items, more } = await listActivity(database(), input);
          const { results } = await database()
            .prepare("SELECT id, name, email FROM users")
            .all<{ id: string; name: string | null; email: string }>();
          const names = new Map(
            results.map((user) => [user.id, user.name || user.email]),
          );
          return {
            more,
            items: items.map((item) => ({
              ...item,
              user: item.user_id ? (names.get(item.user_id) ?? null) : "System",
            })),
          };
        },
      }),
      contact: route({
        permission: ONLY_ADMINISTRATOR,
        methods: ["GET"],
        handler: async (ctx) =>
          (await ctx.settings.get<ContactDetails>(CONTACT_SETTING)) ?? {
            whatsapp: "",
            email: "",
            footer: {},
          },
      }),
      "contact/save": route({
        permission: ONLY_ADMINISTRATOR,
        methods: ["POST"],
        input: z.object({
          whatsapp: z.string().max(60),
          email: z.string().max(254),
          footer: z.object({
            en: z.string().optional(),
            ar: z.string().optional(),
            ckb: z.string().optional(),
          }),
        }),
        handler: async (ctx) => {
          const result = cleanContact(ctx.input);
          if (result.error !== undefined) {
            throw PluginRouteError.badRequest(result.error);
          }
          const { value } = result;
          await ctx.settings.set(CONTACT_SETTING, value);
          await recordActivity(database(), {
            userId: ctx.user?.id,
            action: "settings.changed",
            targetType: "settings",
            targetId: "contact",
          });
          return value;
        },
      }),
    },

    admin: {
      entry: "royalcore",
      pages: [
        { path: "/inquiries", label: "Inquiries", icon: "envelope" },
        { path: "/ready", label: "To finish", icon: "list-checks" },
        { path: "/contact", label: "Contact details", icon: "phone" },
        { path: "/activity", label: "Activity", icon: "clock" },
      ],
      widgets: [
        { id: "inquiries", title: "New inquiries", size: "half" },
        { id: "ready", title: "To finish before launch", size: "half" },
        { id: "activity", title: "Latest changes", size: "half" },
      ],
    },
  });
}
