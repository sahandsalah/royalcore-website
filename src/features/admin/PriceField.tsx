import { useState } from "react";
import { checkPlans, type PlanType, type PricePlan } from "../prices";

const TYPE: Record<PlanType, string> = {
  monthly: "Every month",
  annual: "Every year",
  one_payment: "One payment",
  contact: "Contact us for a price",
};

interface Props {
  value: unknown;
  onChange: (value: unknown) => void;
  label: string;
  id: string;
}

/** Turns "49.50" into 4950 cents, or null when it is not a price. */
function toCents(text: string): number | null {
  const amount = Math.round(Number(text.replace(",", ".")) * 100);
  return text.trim() && Number.isFinite(amount) ? amount : null;
}

function DollarInput({
  cents,
  onChange,
}: {
  cents: number | null | undefined;
  onChange: (cents: number | null) => void;
}) {
  const [text, setText] = useState(cents ? String(cents / 100) : "");
  return (
    <input
      className="rc-input"
      inputMode="decimal"
      dir="ltr"
      value={text}
      onChange={(event) => {
        setText(event.target.value);
        onChange(toCents(event.target.value));
      }}
    />
  );
}

/** Price plans in the product editor, in dollars and dinars. */
export function PriceField({ value, onChange, label, id }: Props) {
  const plans = Array.isArray(value) ? (value as PricePlan[]) : [];
  const problem = checkPlans(plans);

  const change = (index: number, next: Partial<PricePlan>) =>
    onChange(
      plans.map((plan, at) => (at === index ? { ...plan, ...next } : plan)),
    );

  function add() {
    const names = new Set(plans.map((plan) => plan.plan_key));
    let number = plans.length + 1;
    while (names.has(`plan-${number}`)) number += 1;
    onChange([
      ...plans,
      {
        plan_key: `plan-${number}`,
        type: "monthly",
        price_usd: null,
        price_iqd: null,
        approved: false,
      } satisfies PricePlan,
    ]);
  }

  return (
    <div className="rc-prices" role="group" aria-labelledby={`${id}-label`}>
      <strong id={`${id}-label`}>{label}</strong>
      <p>
        Visitors see a price only after you approve it. Without an approved
        price, the page says “Contact us for a price”.
      </p>
      {plans.map((plan, index) => (
        <div className="rc-plan" key={index}>
          <div className="rc-fields">
            <label>
              Permanent name
              <input
                className="rc-input"
                dir="ltr"
                value={plan.plan_key ?? ""}
                onChange={(event) =>
                  change(index, { plan_key: event.target.value })
                }
              />
            </label>
            <label>
              How customers pay
              <select
                className="rc-input"
                value={plan.type}
                onChange={(event) =>
                  change(index, { type: event.target.value as PlanType })
                }
              >
                {Object.entries(TYPE).map(([key, name]) => (
                  <option key={key} value={key}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            {plan.type !== "contact" && (
              <>
                <label>
                  Price in US dollars
                  <DollarInput
                    key={`${plans.length}-${index}`}
                    cents={plan.price_usd}
                    onChange={(price_usd) => change(index, { price_usd })}
                  />
                </label>
                <label>
                  Price in Iraqi dinars
                  <input
                    className="rc-input"
                    inputMode="numeric"
                    dir="ltr"
                    value={plan.price_iqd ?? ""}
                    onChange={(event) => {
                      const digits = event.target.value.replace(/\D/g, "");
                      change(index, {
                        price_iqd: digits ? Number(digits) : null,
                      });
                    }}
                  />
                </label>
              </>
            )}
          </div>
          <div className="rc-row rc-between">
            <label className="rc-check">
              <input
                type="checkbox"
                checked={Boolean(plan.approved)}
                onChange={(event) =>
                  change(index, { approved: event.target.checked })
                }
              />
              Price approved
            </label>
            <button
              type="button"
              className="rc-button rc-danger"
              onClick={() => onChange(plans.filter((_, at) => at !== index))}
            >
              Remove
            </button>
          </div>
        </div>
      ))}
      {problem && (
        <p className="rc-error" role="alert">
          {problem}
        </p>
      )}
      <div>
        <button
          type="button"
          className="rc-button"
          disabled={plans.length >= 12}
          onClick={add}
        >
          Add a price plan
        </button>
      </div>
    </div>
  );
}
