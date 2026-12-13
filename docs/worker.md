# Worker endpoints

The asset files are stored in a private Cloudflare R2 bucket and served by the Worker `persona5-assets-api`. The default base URL is [`DEFAULT_BASE_URL`](/api#default-base-url):

```text
https://p5.humza.website
```

The legacy `https://persona5-assets-api.humzab.workers.dev` host still answers the same API. Prefer the custom domain in new code and docs.

You normally don't call the Worker yourself: [`pull`](/cli#pull) and [`pull()`](/api#pull) do it for you. This page describes the HTTP API for scripts that fetch files directly, for example with [`fileUrl()`](/api#fileurl) and [`authHeaders()`](/api#authheaders).

## Authentication

Every endpoint except `/` and `/health` needs the licence key as a bearer token:

```text
Authorization: Bearer p5a_xxx
```

(`p5a_xxx` is a placeholder, not a real key.) The Worker compares the key with its stored secret. Never put the key in browser code or commit it.

## Endpoints

| Method | Path | Auth | Response |
| --- | --- | --- | --- |
| `GET` | `/` or `/health` | No | `200` `{ "ok": true, "service": "persona5-assets-api" }` |
| `GET`, `HEAD` | `/v1/manifest` | Bearer | `200` the `manifest.json` stored in the bucket |
| `GET`, `HEAD` | `/v1/file/<key>` | Bearer | `200` the file, or `206` for a range request |

`<key>` is the manifest `path`, for example `assets/art/Persona 5 Royal/Characters/Ann Takamaki (Panther)/Art/P5RAnnTakamaki.png`, with each segment URL-encoded. It must start with `assets/` and must not contain `..`.

### Range requests

`GET /v1/file/<key>` supports HTTP `Range` requests. The response includes `accept-ranges: bytes`, and a ranged request returns `206` with `content-range`. Conditional requests (such as `If-None-Match`) can return `304`.

### Response headers

File and manifest responses include:

- `content-type` from the stored object, and `content-length`
- `etag`
- `cache-control: private, no-store`
- `x-sha256`: the file's SHA-256, when stored with the object
- `accept-ranges: bytes`

### Examples

```bash
# Health check (no key)
curl https://p5.humza.website/health

# Remote manifest
curl -H "Authorization: Bearer $P5_ASSETS_KEY" \
  https://p5.humza.website/v1/manifest -o remote-manifest.json

# One file
curl -H "Authorization: Bearer $P5_ASSETS_KEY" \
  "https://p5.humza.website/v1/file/assets/models/Persona%205%20(PS4)/Locations%20-%20Cafe%20Leblanc.zip" \
  -o "Cafe Leblanc.zip"

# First 1 KiB of a file
curl -H "Authorization: Bearer $P5_ASSETS_KEY" -H "Range: bytes=0-1023" \
  "https://p5.humza.website/v1/file/assets/models/Persona%205%20(PS4)/Locations%20-%20Cafe%20Leblanc.zip" -o head.bin
```

```js
const p5 = require('@hum2a/persona5-assets');
const fs = require('fs');

const entry = p5.find('Locations - Cafe Leblanc.zip');
const res = await fetch(p5.fileUrl(entry), { headers: p5.authHeaders() });
if (!res.ok) throw new Error('HTTP ' + res.status);
fs.writeFileSync(entry.filename, Buffer.from(await res.arrayBuffer()));
```

## Errors

| Status | When | Body |
| --- | --- | --- |
| `400` | The file key is badly encoded, doesn't start with `assets/`, or contains `..`. | `{ "error": "Bad key encoding" }` or `{ "error": "Invalid key" }` |
| `401` | Missing or invalid licence key. Includes `www-authenticate: Bearer realm="persona5-assets"`. | `{ "error": "Missing or invalid licence key. Send Authorization: Bearer <P5_ASSETS_KEY>." }` |
| `404` | Unknown path, or the file or manifest isn't in the bucket. | `{ "error": "Not found", ... }` |
| `405` | Method other than `GET` or `HEAD` on an authenticated request. Includes `allow: GET, HEAD`. | `{ "error": "Method not allowed" }` |
| `429` | Too many failed key attempts from one IP (`retry-after: 60`), or too many requests from one IP (`retry-after: 10`). | `{ "error": "Too many failed attempts. Try again later." }` or `{ "error": "Rate limit exceeded. Slow down and retry." }` |

## Rate limits

Limits are per client IP:

| Limit | Allowance |
| --- | --- |
| Failed key attempts | 20 per 60 seconds. Further failures get `429` with `retry-after: 60`. |
| Authenticated requests | 1000 per 60 seconds. Above that, `429` with `retry-after: 10`. |

The client retries `429` and `5xx` responses automatically (see [`pull()`](/api#pull)), waiting for `Retry-After` when it's sent.

## CORS

The Worker sends no CORS headers and doesn't answer CORS preflight requests with permission, so browser JavaScript on another origin can't read its responses. **Browser-side fetching isn't supported.** Download files at build time or on a server (for example with `pull`), then serve them as static files. Never put the licence key in browser code.
