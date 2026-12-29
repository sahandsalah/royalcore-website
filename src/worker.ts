import { EmDashWorker } from "@emdash-cms/cloudflare/worker";
import { checkTestLock, type LockEnv } from "./test-lock";

export {
  EmDashRoom,
  EmDashRoomSite,
  PluginBridge,
} from "@emdash-cms/cloudflare/worker";

export default class RoyalcoreWorker extends EmDashWorker {
  override async fetch(request: Request): Promise<Response> {
    const env = this.env as LockEnv;
    const refused = await checkTestLock(request, env);
    if (refused) return refused;

    const response = await super.fetch(request);
    if (env.SITE_MODE === "live" || response.status === 101) return response;

    // The cache answers before this code runs, so a cached test page would
    // skip the lock.
    const locked = new Response(response.body, response);
    locked.headers.set("Cache-Control", "private, no-store");
    locked.headers.delete("Cloudflare-CDN-Cache-Control");
    locked.headers.delete("CDN-Cache-Control");
    locked.headers.set("X-Robots-Tag", "noindex, nofollow");
    return locked;
  }
}
