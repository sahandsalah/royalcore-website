import { apiFetch, parseApiResponse } from "emdash/plugin-utils";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { LOCALE_INFO, LOCALES, type Locale } from "../../i18n/config";
import type { ActivityRow } from "../activity";
import type { ContactDetails } from "../contact";
import type { Inquiry, InquiryStatus } from "../inquiries";
import {
  COLLECTIONS,
  type Collection,
  type ContentItem,
  type LanguageState,
} from "../readiness";
import { PriceField } from "./PriceField";
import "./screens.css";

/** Our own screens in the admin area. The server checks every permission. */

const ADMIN = "/_emdash/admin";
const OURS = `${ADMIN}/plugins/royalcore`;

async function call<T>(path: string, body?: unknown): Promise<T> {
  const response = await apiFetch(
    `/_emdash/api/plugins/royalcore/${path}`,
    body === undefined
      ? {}
      : {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        },
  );
  if (response.status === 403) {
    throw new Error("Only administrators can open this.");
  }
  return parseApiResponse<T>(
    response,
    "This did not work. Check your connection and try again.",
  );
}

function useData<T>(path: string) {
  const [state, setState] = useState<{ data?: T; error?: string }>({});
  const load = useCallback(async () => {
    try {
      setState({ data: await call<T>(path) });
    } catch (error) {
      setState({ error: (error as Error).message });
    }
  }, [path]);
  useEffect(() => {
    let current = true;
    call<T>(path).then(
      (data) => current && setState({ data }),
      (error: Error) => current && setState({ error: error.message }),
    );
    return () => {
      current = false;
    };
  }, [path]);
  return { ...state, load };
}

function Waiting({ error }: { error?: string | undefined }) {
  return error ? (
    <p className="rc-error" role="alert">
      {error}
    </p>
  ) : (
    <p className="rc-soft">Loading…</p>
  );
}

function Pages({
  page,
  more,
  onChange,
}: {
  page: number;
  more: boolean;
  onChange: (page: number) => void;
}) {
  if (page === 1 && !more) return null;
  return (
    <div className="rc-row">
      <button
        type="button"
        className="rc-button"
        disabled={page === 1}
        onClick={() => onChange(page - 1)}
      >
        Newer
      </button>
      <button
        type="button"
        className="rc-button"
        disabled={!more}
        onClick={() => onChange(page + 1)}
      >
        Older
      </button>
    </div>
  );
}

const when = (time: string) =>
  new Date(time).toLocaleString("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  });

// ---------------------------------------------------------------- Inquiries

const STATUS: Record<InquiryStatus, string> = {
  new: "New",
  in_progress: "In progress",
  closed: "Closed",
};
const KIND: Record<Inquiry["kind"], string> = {
  general: "General question",
  demo: "Product demo",
  quotation: "Quotation",
  product: "Product question",
  notify: "Tell me when it is ready",
};

interface InquiryList {
  items: Inquiry[];
  more: boolean;
  fresh: number;
  old: number;
}

function InquiryDetails({
  item,
  onChange,
}: {
  item: Inquiry;
  onChange: () => Promise<void>;
}) {
  const [note, setNote] = useState(item.admin_note ?? "");
  const [asking, setAsking] = useState(false);
  const [message, setMessage] = useState<{ text: string; bad?: boolean }>();

  async function change(path: string, body: object, done: string) {
    try {
      await call(path, { id: item.id, ...body });
      setMessage({ text: done });
      await onChange();
    } catch (error) {
      setMessage({ text: (error as Error).message, bad: true });
    }
  }

  return (
    <div className="rc-open">
      <p className="rc-message" dir="auto">
        {item.message}
      </p>
      <ul>
        {item.phone && (
          <li>
            Phone:{" "}
            <a href={`tel:${item.phone}`} dir="ltr">
              {item.phone}
            </a>
          </li>
        )}
        {item.email && (
          <li>
            Email: <a href={`mailto:${item.email}`}>{item.email}</a>
          </li>
        )}
        {item.company && (
          <li>
            Company: <bdi>{item.company}</bdi>
          </li>
        )}
        <li>
          Language: {LOCALE_INFO[item.locale as Locale]?.name ?? item.locale}
        </li>
      </ul>
      <label>
        State
        <select
          className="rc-input"
          value={item.status}
          onChange={(event) =>
            change("inquiries/change", { status: event.target.value }, "Saved.")
          }
        >
          {Object.entries(STATUS).map(([value, name]) => (
            <option key={value} value={value}>
              {name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Private note
        <textarea
          className="rc-input"
          dir="auto"
          rows={3}
          maxLength={5000}
          value={note}
          onChange={(event) => setNote(event.target.value)}
        />
      </label>
      <div className="rc-row">
        <button
          type="button"
          className="rc-button rc-main"
          onClick={() =>
            change("inquiries/change", { admin_note: note }, "Note saved.")
          }
        >
          Save note
        </button>
        {asking ? (
          <>
            <span>Delete this inquiry forever?</span>
            <button
              type="button"
              className="rc-button rc-danger"
              onClick={() => change("inquiries/delete", {}, "Deleted.")}
            >
              Yes, delete
            </button>
            <button
              type="button"
              className="rc-button"
              onClick={() => setAsking(false)}
            >
              Keep it
            </button>
          </>
        ) : (
          <button
            type="button"
            className="rc-button rc-danger"
            onClick={() => setAsking(true)}
          >
            Delete
          </button>
        )}
      </div>
      <p role="status" className={message?.bad ? "rc-error" : "rc-soft"}>
        {message?.text}
      </p>
    </div>
  );
}

function InquiriesPage() {
  const [filter, setFilter] = useState({ status: "", kind: "", search: "" });
  const [words, setWords] = useState("");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<string>();
  const { data, error, load } = useData<InquiryList>(
    `inquiries/list?${new URLSearchParams({ ...filter, page: String(page) })}`,
  );

  function choose(change: Partial<typeof filter>) {
    setFilter({ ...filter, ...change });
    setPage(1);
  }

  const filtered = Boolean(filter.status || filter.kind || filter.search);
  return (
    <div className="rc">
      <h1>Inquiries</h1>
      <form
        className="rc-filters"
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          choose({ search: words });
        }}
      >
        <label>
          Search
          <input
            className="rc-input"
            type="search"
            dir="auto"
            maxLength={100}
            value={words}
            onChange={(event) => {
              setWords(event.target.value);
              if (!event.target.value) choose({ search: "" });
            }}
          />
        </label>
        <label>
          State
          <select
            className="rc-input"
            value={filter.status}
            onChange={(event) => choose({ status: event.target.value })}
          >
            <option value="">All</option>
            {Object.entries(STATUS).map(([value, name]) => (
              <option key={value} value={value}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <label>
          About
          <select
            className="rc-input"
            value={filter.kind}
            onChange={(event) => choose({ kind: event.target.value })}
          >
            <option value="">Everything</option>
            {Object.entries(KIND).map(([value, name]) => (
              <option key={value} value={value}>
                {name}
              </option>
            ))}
          </select>
        </label>
      </form>
      {!data && <Waiting error={error} />}
      {data && data.old > 0 && (
        <p>
          {data.old} closed {data.old === 1 ? "inquiry is" : "inquiries are"}{" "}
          older than 12 months. Delete what you no longer need.
        </p>
      )}
      {data?.items.length === 0 && (
        <p>
          {filtered
            ? "No inquiry matches. Try other words or choose All."
            : "No inquiries yet. Messages from the contact form appear here."}
        </p>
      )}
      {data && data.items.length > 0 && (
        <ul className="rc-list">
          {data.items.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                className="rc-line"
                aria-expanded={open === item.id}
                onClick={() => setOpen(open === item.id ? undefined : item.id)}
              >
                <strong>
                  <bdi>{item.name}</bdi>
                </strong>
                <span
                  className="rc-badge"
                  data-tone={item.status === "new" ? "warn" : undefined}
                >
                  {STATUS[item.status]}
                </span>
                <span>
                  {KIND[item.kind]}: <bdi>{item.subject}</bdi>
                </span>
                <span className="rc-soft">{when(item.created_at)}</span>
              </button>
              {open === item.id && (
                <InquiryDetails item={item} onChange={load} />
              )}
            </li>
          ))}
        </ul>
      )}
      {data && <Pages page={page} more={data.more} onChange={setPage} />}
    </div>
  );
}

// ---------------------------------------------------------------- To finish

const STATE: Record<LanguageState, { name: string; tone?: string }> = {
  published: { name: "published", tone: "good" },
  changed: { name: "changes not published", tone: "warn" },
  draft: { name: "draft", tone: "warn" },
  missing: { name: "missing", tone: "warn" },
};
const LANGUAGE: Record<Locale, string> = {
  en: "English",
  ar: "Arabic",
  ckb: "Kurdish",
};

const editorOf = (item: ContentItem, id: string) =>
  `${ADMIN}/content/${item.collection}/${id}`;

function ReadyPage() {
  const [show, setShow] = useState("open");
  const { data, error } = useData<{ items: ContentItem[] }>("readiness");
  const items = data?.items.filter((item) => {
    const states = Object.values(item.languages).map(({ state }) => state);
    if (show === "placeholders") return item.placeholder;
    if (show === "missing") return states.includes("missing");
    if (show === "open") {
      return item.placeholder || states.some((state) => state !== "published");
    }
    return true;
  });
  return (
    <div className="rc">
      <h1>To finish</h1>
      <p>
        Example content and languages that are not ready. Choose a language to
        open it. To add a missing one, open the item and use Translations.
      </p>
      <label className="rc-form">
        Show
        <select
          className="rc-input"
          value={show}
          onChange={(event) => setShow(event.target.value)}
        >
          <option value="open">Everything that is not finished</option>
          <option value="placeholders">Placeholders only</option>
          <option value="missing">Missing languages only</option>
          <option value="all">All content</option>
        </select>
      </label>
      {!items && <Waiting error={error} />}
      {items?.length === 0 && (
        <p>
          {data?.items.length
            ? "Nothing here. This part is finished."
            : "There is no content yet. Start with Services or Pages in the menu."}
        </p>
      )}
      {items && items.length > 0 && (
        <ul className="rc-list">
          {items.map((item) => {
            const first = LOCALES.map((code) => item.languages[code].id).find(
              Boolean,
            ) as string;
            return (
              <li key={first} className="rc-row rc-between">
                <span>
                  <strong>
                    <bdi>{item.title || "Without a title"}</bdi>
                  </strong>{" "}
                  <span className="rc-soft">
                    {COLLECTIONS[item.collection as Collection]}
                  </span>
                </span>
                <span className="rc-row">
                  {item.placeholder && (
                    <span className="rc-badge" data-tone="warn">
                      Placeholder
                    </span>
                  )}
                  {LOCALES.map((code) => {
                    const { id, state } = item.languages[code];
                    return (
                      <a
                        key={code}
                        className="rc-badge"
                        data-tone={STATE[state].tone}
                        href={editorOf(item, id ?? first)}
                      >
                        {LANGUAGE[code]}: {STATE[state].name}
                      </a>
                    );
                  })}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

// ---------------------------------------------------------- Contact details

function ContactForm({ saved }: { saved: ContactDetails }) {
  const [value, setValue] = useState(saved);
  const [message, setMessage] = useState<{ text: string; bad?: boolean }>();

  async function save(event: { preventDefault(): void }) {
    event.preventDefault();
    try {
      setValue(await call<ContactDetails>("contact/save", value));
      setMessage({ text: "Saved. The website shows it now." });
    } catch (error) {
      setMessage({ text: (error as Error).message, bad: true });
    }
  }

  return (
    <form className="rc-form" onSubmit={save} noValidate>
      <label>
        WhatsApp number, with country code
        <input
          className="rc-input"
          type="tel"
          dir="ltr"
          maxLength={60}
          placeholder="+964 750 000 0000"
          value={value.whatsapp}
          onChange={(event) =>
            setValue({ ...value, whatsapp: event.target.value })
          }
        />
      </label>
      <label>
        Business email
        <input
          className="rc-input"
          type="email"
          dir="ltr"
          maxLength={254}
          value={value.email}
          onChange={(event) =>
            setValue({ ...value, email: event.target.value })
          }
        />
      </label>
      {LOCALES.map((code) => (
        <label key={code}>
          Footer sentence in {LANGUAGE[code]}
          <input
            className="rc-input"
            type="text"
            lang={code}
            dir={LOCALE_INFO[code].dir}
            maxLength={200}
            value={value.footer[code] ?? ""}
            onChange={(event) =>
              setValue({
                ...value,
                footer: { ...value.footer, [code]: event.target.value },
              })
            }
          />
        </label>
      ))}
      <div className="rc-row">
        <button type="submit" className="rc-button rc-main">
          Save
        </button>
        <span role="status" className={message?.bad ? "rc-error" : "rc-soft"}>
          {message?.text}
        </span>
      </div>
    </form>
  );
}

function ContactPage() {
  const { data, error } = useData<ContactDetails>("contact");
  return (
    <div className="rc">
      <h1>Contact details</h1>
      <p>
        These appear in the footer of every page. Empty fields are not shown.
        Without a footer sentence, the slogan is shown.
      </p>
      {data ? <ContactForm saved={data} /> : <Waiting error={error} />}
    </div>
  );
}

// ----------------------------------------------------------------- Activity

const ACTION: Record<string, string> = {
  "content.published": "Published",
  "content.taken_down": "Took down",
  "content.scheduled": "Planned the publication of",
  "content.restored": "Restored",
  "content.deleted": "Moved to trash",
  "content.deleted_forever": "Deleted forever",
  "price.changed": "Changed approved prices",
  "user.signed_in": "Signed in",
  "user.invited": "Invited a user",
  "user.joined": "Created an account from an invitation",
  "user.changed": "Changed a user",
  "user.disabled": "Blocked a user",
  "user.enabled": "Unblocked a user",
  "user.recovery_sent": "Sent a sign-in link to a user",
  "passkey.added": "Added a passkey",
  "passkey.removed": "Removed a passkey",
  "settings.changed": "Changed settings",
  "menu.changed": "Changed a menu",
  "menu.deleted": "Deleted a menu",
  "category.changed": "Changed categories or tags",
  "category.deleted": "Deleted a category or tag",
  "file.deleted": "Deleted a file",
  "structure.changed": "Changed the content structure",
  "inquiry.deleted": "Deleted an inquiry",
};

type ActivityList = {
  items: (ActivityRow & { user: string | null })[];
  more: boolean;
};

function describe(item: ActivityRow): ReactNode {
  const type = COLLECTIONS[item.target_type as Collection];
  const name =
    item.detail ??
    (["settings", "menu", "category"].includes(item.target_type ?? "")
      ? item.target_id
      : null);
  const about = [type, name].filter(Boolean).join(": ");
  return (
    <>
      {ACTION[item.action] ?? item.action}
      {about && (
        <>
          {" ("}
          <bdi>{about}</bdi>)
        </>
      )}
    </>
  );
}

function ActivityPage() {
  const [page, setPage] = useState(1);
  const { data, error } = useData<ActivityList>(`activity/list?page=${page}`);
  return (
    <div className="rc">
      <h1>Activity</h1>
      <p>Important changes of the last 12 months. Nobody can edit this list.</p>
      {!data && <Waiting error={error} />}
      {data?.items.length === 0 && <p>Nothing was recorded yet.</p>}
      {data && data.items.length > 0 && (
        <ul className="rc-list">
          {data.items.map((item) => (
            <li key={item.id} className="rc-row rc-between">
              <span>{describe(item)}</span>
              <span className="rc-soft">
                <bdi>{item.user ?? "Deleted user"}</bdi>,{" "}
                {when(item.created_at)}
              </span>
            </li>
          ))}
        </ul>
      )}
      {data && <Pages page={page} more={data.more} onChange={setPage} />}
    </div>
  );
}

// ---------------------------------------------------------------- Dashboard

function InquiriesWidget() {
  const { data, error } = useData<InquiryList>("inquiries/list?status=new");
  return (
    <div className="rc rc-widget">
      {!data && <Waiting error={error} />}
      {data?.items.length === 0 && <p>No new inquiries.</p>}
      <ul>
        {data?.items.slice(0, 5).map((item) => (
          <li key={item.id}>
            <span>
              <bdi>{item.name}</bdi>, {KIND[item.kind].toLowerCase()}
            </span>
            <span className="rc-soft">{when(item.created_at)}</span>
          </li>
        ))}
      </ul>
      {data && (
        <a href={`${OURS}/inquiries`}>
          {data.fresh > 5 ? `See all ${data.fresh}` : "Open inquiries"}
        </a>
      )}
    </div>
  );
}

function ReadyWidget() {
  const { data, error } = useData<{ items: ContentItem[] }>("readiness");
  const count = (test: (item: ContentItem) => boolean) =>
    data?.items.filter(test).length ?? 0;
  const lines: [string, number][] = [
    ["Placeholders", count((item) => item.placeholder)],
    [
      "Missing in English",
      count((item) => item.languages.en.state === "missing"),
    ],
    [
      "Missing in Arabic",
      count((item) => item.languages.ar.state === "missing"),
    ],
    [
      "Missing in Kurdish",
      count((item) => item.languages.ckb.state === "missing"),
    ],
    [
      "With changes that are not published",
      count((item) =>
        Object.values(item.languages).some(({ state }) =>
          ["draft", "changed"].includes(state),
        ),
      ),
    ],
  ];
  return (
    <div className="rc rc-widget">
      {!data && <Waiting error={error} />}
      {data && (
        <ul>
          {lines.map(([name, number]) => (
            <li key={name}>
              {name}
              <strong>{number}</strong>
            </li>
          ))}
        </ul>
      )}
      {data && <a href={`${OURS}/ready`}>See the list</a>}
    </div>
  );
}

function ActivityWidget() {
  const { data, error } = useData<ActivityList>("activity/list?size=5");
  return (
    <div className="rc rc-widget">
      {!data && <Waiting error={error} />}
      <ul>
        {data?.items.map((item) => (
          <li key={item.id}>
            <span>{describe(item)}</span>
            <span className="rc-soft">{when(item.created_at)}</span>
          </li>
        ))}
      </ul>
      {data && <a href={`${OURS}/activity`}>See all changes</a>}
    </div>
  );
}

export const pages = {
  "/inquiries": InquiriesPage,
  "/ready": ReadyPage,
  "/contact": ContactPage,
  "/activity": ActivityPage,
};
export const widgets = {
  inquiries: InquiriesWidget,
  ready: ReadyWidget,
  activity: ActivityWidget,
};
export const fields = { prices: PriceField };
