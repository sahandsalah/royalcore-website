import { LOCALES, type Locale } from "../i18n/config";

/** Contact details that the administrator changes in the admin area. */
export interface ContactDetails {
  /** International form, for example +9647500000000. Empty when not known. */
  whatsapp: string;
  email: string;
  /** Sentence in the footer. The slogan is shown when it is empty. */
  footer: Partial<Record<Locale, string>>;
}

export const PLUGIN_ID = "royalcore";
export const CONTACT_SETTING = "contact";

export const toLatinDigits = (text: string) =>
  text.replace(/[٠-٩۰-۹]/g, (digit) => String(digit.charCodeAt(0) & 0x0f));

export function cleanContact(input: {
  whatsapp: string;
  email: string;
  footer: Partial<Record<Locale, string | undefined>>;
}): { value: ContactDetails; error?: undefined } | { error: string } {
  const whatsapp = toLatinDigits(input.whatsapp)
    .replace(/[^\d+]/g, "")
    .replace(/^00/, "+");
  if (whatsapp && !/^\+[1-9]\d{7,14}$/.test(whatsapp)) {
    return {
      error:
        "Write the WhatsApp number with its country code, for example +964 750 000 0000.",
    };
  }
  const email = input.email.trim();
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return {
      error: "Write a complete email address, for example name@example.com.",
    };
  }
  const footer: ContactDetails["footer"] = {};
  for (const locale of LOCALES) {
    const text = input.footer[locale]?.trim();
    if (text && text.length > 200) {
      return { error: "The footer sentence can have up to 200 characters." };
    }
    if (text) footer[locale] = text;
  }
  return { value: { whatsapp, email, footer } };
}
