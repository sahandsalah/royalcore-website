import { EmDashWorker } from "@emdash-cms/cloudflare/worker";
import {
  changesPages,
  copyKey,
  mayUseCopy,
  readCopy,
  saveCopy,
  startNewVersion,
} from "./page-copies";
import { checkTestLock, isOpen, type LockEnv } from "./test-lock";

export {
  EmDashRoom,
  EmDashRoomSite,
  PluginBridge,
} from "@emdash-cms/cloudflare/worker";

interface Env extends LockEnv {
  DB: D1Database;
  PAGES?: KVNamespace;
}

export default class RoyalcoreWorker extends EmDashWorker {
  override async fetch(request: Request): Promise<Response> {
    const env = this.env as Env;
    const refused = await checkTestLock(request, env);
    if (refused) return refused;

    const response = await this.answer(request, env);
    if (isOpen(env) || response.status === 101) return response;

    // A cache in front of this code would skip the lock.
    const locked = new Response(response.body, response);
    locked.headers.set("Cache-Control", "private, no-store");
    locked.headers.delete("Cloudflare-CDN-Cache-Control");
    locked.headers.delete("CDN-Cache-Control");
    locked.headers.set("X-Robots-Tag", "noindex, nofollow");
    return locked;
  }

  private async answer(request: Request, env: Env): Promise<Response> {
    // The website also works without copies, for example when the daily limit
    // of Workers KV is reached.
    const { DB: db, PAGES: kv } = env;
    const report = (error: unknown) => {
      console.error("[page-copies]", error);
      return null;
    };
    if (kv && mayUseCopy(request)) {
      const key = await copyKey(db, request).catch(report);
      const copy = key && (await readCopy(kv, key).catch(report));
      if (copy) return copy;
      const response = await super.fetch(request);
      if (key) {
        this.ctx.waitUntil(saveCopy(kv, key, response.clone()).catch(report));
      }
      return response;
    }

    const response = await super.fetch(request);
    if (
      response.ok &&
      changesPages(request.method, new URL(request.url).pathname)
    ) {
      await startNewVersion(db).catch(report);
    }
    return response;
  }

  /** EmDash calls this after it published something at its planned time. */
  override async emdashInvalidateCache(tags: string[]): Promise<void> {
    await super.emdashInvalidateCache(tags);
    await startNewVersion((this.env as Env).DB);
  }
}
