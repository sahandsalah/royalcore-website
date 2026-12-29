import type { APIContext } from "astro";
import { describeRequest, recordActivity } from "../activity";
import { database } from "../environment";
import { UPLOAD_MESSAGE } from "../uploads";

const API = "/_emdash/api";

/** Writes finished admin changes in the activity record. */
export async function recordRequest(
  { request, url, locals }: APIContext,
  response: Response,
): Promise<void> {
  if (!response.ok) return;
  const change = describeRequest(
    request.method,
    url.pathname.slice(API.length),
  );
  if (!change) return;

  let userId = (locals as { user?: { id: string } | null }).user?.id;
  if (["user.signed_in", "user.joined"].includes(change.action)) {
    // The person is known only from the answer.
    const body: any = await response
      .clone()
      .json()
      .catch(() => null);
    userId = body?.data?.user?.id ?? userId;
    change.targetId = userId;
  }
  await recordActivity(database(), { userId, ...change });
}

/** Says which files are accepted, instead of only "Upload failed". */
export function explainUpload(
  { request, url }: APIContext,
  response: Response,
): Response {
  const upload =
    request.method === "POST" &&
    (url.pathname === `${API}/media` ||
      /\/media\/[^/]+\/replace$/.test(url.pathname));
  if (!upload || response.ok || ![400, 413, 500].includes(response.status)) {
    return response;
  }
  return Response.json(
    {
      success: false,
      error: { code: "UPLOAD_REFUSED", message: UPLOAD_MESSAGE },
    },
    {
      status: response.status === 413 ? 413 : 400,
      headers: { "Cache-Control": "private, no-store" },
    },
  );
}
