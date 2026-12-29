/**
 * Price plans of a product. DATABASE.md, section 4, explains the rules.
 * Dollar prices are whole cents and dinar prices are whole dinars.
 */
export const PLAN_TYPES = [
  "monthly",
  "annual",
  "one_payment",
  "contact",
] as const;
export type PlanType = (typeof PLAN_TYPES)[number];

export interface PricePlan {
  plan_key: string;
  type: PlanType;
  price_usd?: number | null;
  price_iqd?: number | null;
  approved?: boolean | null;
}

const isEmpty = (value: unknown) =>
  value === null || value === undefined || value === "";
const isPrice = (value: unknown) =>
  Number.isSafeInteger(value) && (value as number) > 0;

/** Says what is wrong with the plans, or null when they can be saved. */
export function checkPlans(value: unknown): string | null {
  if (isEmpty(value)) return null;
  if (!Array.isArray(value)) return "Price plans must be a list.";

  const names = new Set<string>();
  for (const plan of value as Partial<PricePlan>[]) {
    const name = plan?.plan_key ?? "";
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name)) {
      return "Each price plan needs a permanent name in small English letters, for example standard-monthly.";
    }
    if (names.has(name)) {
      return `Two price plans have the same permanent name: ${name}.`;
    }
    names.add(name);
    if (!PLAN_TYPES.includes(plan.type as PlanType)) {
      return `Choose a type for the price plan ${name}.`;
    }
    for (const price of [plan.price_usd, plan.price_iqd]) {
      if (!isEmpty(price) && !isPrice(price)) {
        return `The price of ${name} must be a number that is more than zero.`;
      }
    }
    const hasPrice = isPrice(plan.price_usd) || isPrice(plan.price_iqd);
    if (plan.approved && plan.type !== "contact" && !hasPrice) {
      return `${name} needs a price before it can be approved.`;
    }
  }
  return null;
}

/** The only plans that visitors may see. */
export function approvedPlans(value: unknown): PricePlan[] {
  return Array.isArray(value)
    ? (value as PricePlan[]).filter((plan) => plan?.approved)
    : [];
}

const fingerprint = (plan: PricePlan) =>
  JSON.stringify([
    plan.plan_key,
    plan.type,
    plan.price_usd || null,
    plan.price_iqd || null,
  ]);

/** True when a plan was approved, or an approved price was changed. */
export function newlyApproved(before: unknown, after: unknown): boolean {
  const known = new Set(approvedPlans(before).map(fingerprint));
  return approvedPlans(after).some((plan) => !known.has(fingerprint(plan)));
}

export function describePlans(value: unknown): string {
  const plans = approvedPlans(value).map((plan) => {
    const prices = [
      plan.price_usd &&
        `$${(plan.price_usd / 100).toLocaleString("en-US", { minimumFractionDigits: 2 })}`,
      plan.price_iqd && `${plan.price_iqd.toLocaleString("en-US")} IQD`,
    ].filter(Boolean);
    return `${plan.plan_key}: ${prices.join(", ") || "contact us"}`;
  });
  return plans.join("; ") || "No approved price";
}
