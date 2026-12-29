import { describe, expect, it } from "vitest";
import {
  approvedPlans,
  checkPlans,
  describePlans,
  newlyApproved,
  type PricePlan,
} from "../../src/features/prices";

const monthly: PricePlan = {
  plan_key: "standard-monthly",
  type: "monthly",
  price_usd: 4950,
  price_iqd: 65000,
  approved: true,
};

describe("checkPlans", () => {
  it.each([
    ["no plans", []],
    ["nothing", null],
    ["an approved plan with a price", [monthly]],
    ["one currency only", [{ ...monthly, price_usd: null }]],
    [
      "a plan without a price that is not approved",
      [{ plan_key: "a", type: "annual" }],
    ],
    ["contact us", [{ plan_key: "a", type: "contact", approved: true }]],
  ])("accepts %s", (_, plans) => {
    expect(checkPlans(plans)).toBeNull();
  });

  it.each([
    [
      "an approved plan without a price",
      [{ ...monthly, price_usd: null, price_iqd: null }],
      /needs a price/,
    ],
    ["a price of zero", [{ ...monthly, price_usd: 0 }], /more than zero/],
    ["a negative price", [{ ...monthly, price_iqd: -1 }], /more than zero/],
    ["half a cent", [{ ...monthly, price_usd: 1.5 }], /more than zero/],
    ["the same name twice", [monthly, monthly], /same permanent name/],
    ["a name with spaces", [{ ...monthly, plan_key: "My plan" }], /small/],
    ["an unknown type", [{ ...monthly, type: "weekly" }], /type/],
    ["something that is not a list", "x", /list/],
  ])("refuses %s", (_, plans, message) => {
    expect(checkPlans(plans)).toMatch(message);
  });
});

it("shows visitors only approved prices", () => {
  const draft = { ...monthly, plan_key: "b", approved: false };
  expect(approvedPlans([monthly, draft])).toEqual([monthly]);
  expect(approvedPlans(undefined)).toEqual([]);
});

it("notices approvals and changes of approved prices", () => {
  expect(newlyApproved([monthly], [monthly])).toBe(false);
  expect(newlyApproved([monthly], [])).toBe(false);
  expect(newlyApproved([], [{ ...monthly, approved: false }])).toBe(false);
  expect(newlyApproved([], [monthly])).toBe(true);
  expect(newlyApproved([monthly], [{ ...monthly, price_usd: 1 }])).toBe(true);
});

it("writes prices in words for the activity record", () => {
  expect(describePlans([monthly])).toBe("standard-monthly: $49.50, 65,000 IQD");
  expect(describePlans([])).toBe("No approved price");
});
