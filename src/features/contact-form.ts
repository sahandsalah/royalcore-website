import { localePath, type Locale } from "../i18n/config";
import { toLatinDigits } from "./contact";
import { INQUIRY_KINDS, type InquiryKind } from "./inquiries";

/** What the visitor wrote, ready to be saved. */
export interface FormValues {
  about: InquiryKind;
  name: string;
  phone: string | null;
  email: string | null;
  company: string | null;
  message: string;
  /** Made for each opened form. Stops the same form from being saved twice. */
  key: string;
}
export type FormErrors = Partial<Record<"name" | "contact" | "message", true>>;

/** Reads one contact answer that is either an email address or a phone number. */
function readContact(
  text: string,
): { phone: string } | { email: string } | null {
  if (text.includes("@")) {
    const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text);
    return isEmail && text.length <= 254 ? { email: text } : null;
  }
  const phone = toLatinDigits(text);
  const digits = phone.replace(/\D/g, "").length;
  const isPhone = /^[\d\s()+./-]{7,40}$/.test(phone);
  return isPhone && digits >= 7 && digits <= 15 ? { phone } : null;
}

export function readForm(data: FormData): {
  values: FormValues;
  errors: FormErrors;
} {
  const read = (name: string) => {
    const value = data.get(name);
    return typeof value === "string" ? value.trim() : "";
  };
  const errors: FormErrors = {};
  const name = read("name");
  if (!name || name.length > 120) errors.name = true;
  const contact = readContact(read("contact"));
  if (!contact) errors.contact = true;
  const message = read("message");
  if (!message || message.length > 5000) errors.message = true;

  const about = read("about") as InquiryKind;
  const key = read("key");
  return {
    values: {
      about: INQUIRY_KINDS.includes(about) ? about : "general",
      name,
      phone: null,
      email: null,
      ...contact,
      company: read("company").slice(0, 160) || null,
      message,
      key: /^[\w-]{20,60}$/.test(key) ? key : crypto.randomUUID(),
    },
    errors,
  };
}

/** The administrator reads these words, so they are always in English. */
const SUBJECTS: Record<InquiryKind, string> = {
  general: "General question",
  demo: "Product demo",
  quotation: "Quotation",
  product: "Product question",
  notify: "Tell me when it is ready",
};

export function subjectOf(
  about: InquiryKind,
  item?: string,
  plan?: string,
): string {
  const details = [item, plan].filter(Boolean).join(", ");
  const subject = SUBJECTS[about] + (details ? `: ${details}` : "");
  return subject.slice(0, 200);
}

export const whatsappLink = (number: string, message: string) =>
  `https://wa.me/${number.replace(/\D/g, "")}?text=${encodeURIComponent(message)}`;

/** Asks Cloudflare Turnstile whether a person sent the form. */
export async function isPerson(
  secret: string,
  token: string,
  ask: typeof fetch = fetch,
): Promise<boolean> {
  if (!token) return false;
  try {
    const response = await ask(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        body: new URLSearchParams({ secret, response: token }),
      },
    );
    const { success } = (await response.json()) as { success?: boolean };
    return success === true;
  } catch {
    return false;
  }
}

/** Address of the contact page with the subject already chosen. */
export function contactPath(
  locale: Locale,
  about: InquiryKind,
  item?: string,
  plan?: string,
): string {
  const query = new URLSearchParams({ about });
  if (item) query.set("item", item);
  if (plan) query.set("plan", plan);
  return `${localePath(locale, "contact")}?${query}`;
}
