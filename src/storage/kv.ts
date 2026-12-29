import { env } from "cloudflare:workers";
import {
  EmDashStorageError,
  type DownloadResult,
  type ListOptions,
  type ListResult,
  type Storage,
  type UploadResult,
} from "emdash";
import { fileMatchesType } from "../features/uploads";

/**
 * Keeps pictures in Workers KV, because R2 asks for a payment card.
 * A file can be 25 MiB at most, and a change can take a minute to show
 * everywhere. To use R2 later, change `storage` in astro.config.mjs and copy
 * the files.
 */
interface Metadata {
  contentType: string;
  size: number;
  uploaded: string;
}

class KvStorage implements Storage {
  constructor(private kv: KVNamespace) {}

  async upload(
    options: Parameters<Storage["upload"]>[0],
  ): Promise<UploadResult> {
    const { key, contentType } = options;
    try {
      const bytes = await new Response(options.body as BodyInit).arrayBuffer();
      if (!fileMatchesType(contentType, new Uint8Array(bytes))) {
        throw new Error(`This is not a real ${contentType} file.`);
      }
      const metadata: Metadata = {
        contentType,
        size: bytes.byteLength,
        uploaded: new Date().toISOString(),
      };
      await this.kv.put(key, bytes, { metadata });
      return { key, url: this.getPublicUrl(key), size: bytes.byteLength };
    } catch (error) {
      throw new EmDashStorageError(
        `Failed to upload file: ${key}`,
        "UPLOAD_FAILED",
        error,
      );
    }
  }

  async download(key: string): Promise<DownloadResult> {
    const { value, metadata } = await this.kv
      .getWithMetadata<Metadata>(key, "stream")
      .catch((error: unknown) => {
        throw new EmDashStorageError(
          `Failed to download file: ${key}`,
          "DOWNLOAD_FAILED",
          error,
        );
      });
    if (!value || !metadata) {
      throw new EmDashStorageError(`File not found: ${key}`, "NOT_FOUND");
    }
    return {
      body: value as DownloadResult["body"],
      contentType: metadata.contentType,
      size: metadata.size,
      lastModified: new Date(metadata.uploaded),
    };
  }

  async delete(key: string): Promise<void> {
    try {
      await this.kv.delete(key);
    } catch (error) {
      throw new EmDashStorageError(
        `Failed to delete file: ${key}`,
        "DELETE_FAILED",
        error,
      );
    }
  }

  async exists(key: string): Promise<boolean> {
    const { keys } = await this.listKeys(key, 1);
    return keys[0]?.name === key;
  }

  async list(options: ListOptions = {}): Promise<ListResult> {
    const result = await this.listKeys(
      options.prefix,
      options.limit,
      options.cursor,
    );
    return {
      files: result.keys.map(({ name, metadata }) => ({
        key: name,
        size: metadata?.size ?? 0,
        lastModified: new Date(metadata?.uploaded ?? 0),
      })),
      ...(result.list_complete ? {} : { nextCursor: result.cursor }),
    };
  }

  private async listKeys(prefix?: string, limit = 1000, cursor?: string) {
    try {
      return await this.kv.list<Metadata>({
        prefix: prefix ?? null,
        limit: Math.min(limit, 1000),
        cursor: cursor ?? null,
      });
    } catch (error) {
      throw new EmDashStorageError(
        "Failed to list files",
        "LIST_FAILED",
        error,
      );
    }
  }

  async getSignedUploadUrl(): Promise<never> {
    throw new EmDashStorageError(
      "Uploads go through the website.",
      "NOT_SUPPORTED",
    );
  }

  getPublicUrl(key: string): string {
    return `/_emdash/api/media/file/${key}`;
  }
}

export function createStorage(): Storage {
  const kv = (env as { MEDIA?: KVNamespace }).MEDIA;
  if (!kv) {
    throw new EmDashStorageError(
      "The MEDIA storage is not connected.",
      "BINDING_NOT_FOUND",
    );
  }
  return new KvStorage(kv);
}
