import { env } from "cloudflare:workers";
import { groupOf, loadList } from "../content/load";
import type { Locale } from "../i18n/config";
import {
  isPerson,
  readForm,
  subjectOf,
  type FormErrors,
  type FormValues,
} from "./contact-form";
import { database, personCheckKey } from "./environment";
import { createInquiry } from "./inquiries";
import type { Words } from "../i18n/ui";

const bindings = env as unknown as {
  CONTACT_LIMIT?: RateLimit;
  TURNSTILE_SECRET_KEY?: string;
};

export interface AskedItem {
  title: string;
  /** For the administrator, who reads English. */
  englishTitle: string;
  product: string | null;
}

/** The service, product or project that the visitor came from. */
export async function findAskedItem(
  locale: Locale,
  slug: string | null,
): Promise<AskedItem | null> {
  if (!slug || !/^[a-z0-9-]{1,100}$/.test(slug)) return null;
  for (const type of ["products", "services", "projects"] as const) {
    const where = { slug };
    const [item] = await loadList(type, locale, { where });
    if (!item) continue;
    const [english] =
      locale === "en" ? [item] : await loadList(type, "en", { where });
    return {
      title: item.data.title,
      englishTitle: (english ?? item).data.title,
      product: type === "products" ? groupOf(item.data) : null,
    };
  }
  return null;
}

export type SendResult =
  | { sent: true }
  | {
      sent: false;
      values: FormValues;
      errors: FormErrors;
      /** The phone number or email, as the visitor wrote it. */
      contact: string;
      /** Why a complete form was not saved. */
      problem?: Extract<keyof Words, "errorMany" | "errorPerson" | "errorSave">;
    };

export async function sendForm(
  request: Request,
  locale: Locale,
  item: AskedItem | null,
  plan: string | null,
): Promise<SendResult> {
  const data = await request.formData();
  // People do not see this field. A program that fills it in is told that the
  // message was sent, so it does not try again.
  if (data.get("website")) return { sent: true };

  const { values, errors } = readForm(data);
  const contact = String(data.get("contact") ?? "");
  const answer = { sent: false, values, errors, contact } as const;
  if (Object.keys(errors).length > 0) return answer;
  const failed = (problem: "errorMany" | "errorPerson" | "errorSave") => ({
    ...answer,
    problem,
  });

  // Cloudflare counts the messages of an address. We do not keep the address.
  const visitor = request.headers.get("CF-Connecting-IP") ?? "unknown";
  const limit = await bindings.CONTACT_LIMIT?.limit({ key: visitor });
  if (limit && !limit.success) return failed("errorMany");

  if (personCheckKey()) {
    const token = data.get("cf-turnstile-response");
    const person = await isPerson(
      bindings.TURNSTILE_SECRET_KEY!,
      typeof token === "string" ? token : "",
    );
    if (!person) return failed("errorPerson");
  }

  const planKey = plan && /^[\w-]{1,40}$/.test(plan) ? plan : undefined;
  try {
    await createInquiry(database(), {
      ...values,
      subject: subjectOf(values.about, item?.englishTitle, planKey),
      product: item?.product ?? null,
      locale,
    });
    return { sent: true };
  } catch {
    // The words of the visitor must not reach a log.
    console.error("An inquiry could not be saved.");
    return failed("errorSave");
  }
}
