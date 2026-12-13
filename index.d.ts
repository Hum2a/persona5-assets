export type AssetType = 'art' | 'model';

export interface AssetEntry {
  /** Unique slug id, e.g. "art-persona-5-royal-characters-ann-takamaki-panther-art-p5ranntakamaki" */
  id: string;
  type: AssetType;
  /** e.g. "Persona 5", "Persona 5 Royal", "Persona 5 Strikers" */
  game: string | null;
  /** e.g. "Portraits", "Cut-ins", "Key Visuals and Promo", "Playable Characters" */
  category: string | null;
  character: string | null;
  filename: string;
  /** Storage key / path, using forward slashes, e.g. "assets/art/Persona 5/..." */
  path: string;
  bytes: number;
  /** Hex SHA-256 of the file; pull() verifies downloads against it. */
  sha256: string;
  /** Images only. */
  width?: number;
  /** Images only. */
  height?: number;
  /** Models only, e.g. "PS4", "PC", "Vita", "Switch", "PS3". */
  platform?: string;
  /** Models only, for outfit-style entries. */
  outfit?: string;
}

export interface Manifest {
  name: string;
  generatedAt: string;
  notice: string;
  count: number;
  extraFiles: string[];
  assets: AssetEntry[];
}

export interface AssetFilter {
  type?: AssetType | string;
  game?: string;
  character?: string;
  category?: string;
  platform?: string;
  /** Free-text search across id, filename, game, category, character. */
  search?: string;
  /** Require exact (case/punctuation-insensitive) equality for game/character/category/platform. */
  exact?: boolean;
}

export interface RemoteOptions {
  /** Licence key. Defaults to process.env.P5_ASSETS_KEY. */
  key?: string;
  /** Asset API base URL. Defaults to process.env.P5_ASSETS_URL, then DEFAULT_BASE_URL. */
  baseUrl?: string;
}

export interface PullProgress {
  entry: AssetEntry;
  status: 'downloaded' | 'skipped' | 'extracted' | 'failed';
  done: number;
  total: number;
}

export interface PullOptions extends RemoteOptions {
  /** Put files directly in dest (name clashes get " (2)" suffixes). */
  flat?: boolean;
  /** Unzip models into <dest>/models/<game folder>/<model name>/ instead of saving the zip. */
  extractModels?: boolean;
  /** Plan only; nothing is downloaded and no key is needed. */
  dryRun?: boolean;
  /** Parallel downloads (1-32, default 6). */
  concurrency?: number;
  /** Retries per file for network errors, 429 and 5xx (default 4). */
  retries?: number;
  onProgress?: (p: PullProgress) => void;
}

export interface PullResult {
  destDir: string;
  total: number;
  downloaded: number;
  skipped: number;
  extracted: number;
  extractedFiles: number;
  bytes: number;
  failed: { path: string; error: string }[];
  dryRun: boolean;
  /** Only for dryRun. */
  planned?: { path: string; to: string }[];
}

/** Default Worker URL of the private asset store. */
export declare const DEFAULT_BASE_URL: string;
/** Thrown (code "P5_NO_KEY") when a remote call has no licence key. */
export declare class MissingKeyError extends Error { code: 'P5_NO_KEY'; }

/** Local asset cache folder (P5_ASSETS_DIR, or <package>/assets). Not shipped on npm. */
export declare const assetsDir: string;
export declare const packageDir: string;
export declare const artDir: string;
export declare const modelsDir: string;
export declare const manifest: Manifest;
export declare function list(filter?: AssetFilter): AssetEntry[];
export declare function find(idOrRelPath: string): AssetEntry | undefined;
/** Absolute local path for an asset id, manifest path, or filename. Throws if unknown, or (code "P5_NOT_LOCAL") if the file isn't in the local cache. */
export declare function resolve(idOrRelPath: string): string;
/** Where the entry lives in the local cache, whether or not the file exists. */
export declare function absolutePath(entry: AssetEntry): string;
export declare function hasLocalFile(entry: AssetEntry): boolean;
export declare function hasLocalFiles(): boolean;
/** Download matching assets from the private store into dest (<dest>/art/..., <dest>/models/...). Verifies sha256 and skips files that already match. */
export declare function pull(filter: AssetFilter | undefined, dest: string, opts?: PullOptions): Promise<PullResult>;
/** Remote URL for an asset id, path, or entry. Fetch it with authHeaders(). */
export declare function fileUrl(idOrEntry: string | AssetEntry, opts?: RemoteOptions): string;
export declare function manifestUrl(opts?: RemoteOptions): string;
/** { authorization: "Bearer <key>" }. Throws MissingKeyError if there is no key. */
export declare function authHeaders(opts?: RemoteOptions): { authorization: string };
/** Fetch the manifest from the remote store. */
export declare function fetchManifest(opts?: RemoteOptions): Promise<Manifest>;

declare const api: {
  assetsDir: string;
  packageDir: string;
  artDir: string;
  modelsDir: string;
  manifest: Manifest;
  list: typeof list;
  find: typeof find;
  resolve: typeof resolve;
  absolutePath: typeof absolutePath;
  hasLocalFile: typeof hasLocalFile;
  hasLocalFiles: typeof hasLocalFiles;
  pull: typeof pull;
  fileUrl: typeof fileUrl;
  manifestUrl: typeof manifestUrl;
  authHeaders: typeof authHeaders;
  fetchManifest: typeof fetchManifest;
  DEFAULT_BASE_URL: string;
  MissingKeyError: typeof MissingKeyError;
};
export default api;
