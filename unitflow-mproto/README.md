# UnitFlow M-Proto Plugin for Antigravity CLI (`agy`) — v0.4.8

> **Release Tier**: Level-2 Client-App Adapter Plugin (Antigravity CLI / IDE) built on top of the Level-1 standard host plugin `mcp-unitflow` and `UnitFlowCore`.

This self-contained client-app plugin connects Antigravity CLI (`agy`) to the dual-audited **UnitFlow M-Proto** MCP server (`vendor/mcp-unitflow` + `vendor/UnitFlowCore`), requiring zero external repo checkouts after installation:

- **Hardened OS Sandbox (`bwrap-emptyroot-netns` / `docker-offline-netns`)**: All untrusted file reads/writes, manifest scans, diff previews, shell commands, probes, and certified exports run confined inside empty-root Linux bubblewrap (or offline Docker containers) with `--unshare-net` and `--cap-drop ALL`.
- **Unified `UnitFlowCore` Engine (`core-unified`) & Fast `sparse` Mode**: Full 5-role supervision (`preplanning -> reviewer -> unit_router -> executor -> result_check`) or fast 2-role execution + independent audit, with durable SQLite crash recovery.
- **Monotonic Lease Fencing, Blind-First Auditing & Recoverable Gates**: Prevents stale submissions, preserves active leases on recoverable validation errors (including pre-seal `result_check(ACCEPT)` provenance/failure checks), enforces positive repo-anchored verification, and supports controlled certified `unitflow_export`.
- **Safe Sandbox Disk GC (`unitflow_cleanup`)**: Controller/admin-only cleanup and post-export retention pruning that strictly skips active/non-terminal workflows and preserves `control/` audit trails by default.

## Installation

First build and verify the ignored `vendor/` runtime bundle from the repository root:

```bash
node ./scripts/build-client-plugins.mjs --only antigravity
node ./scripts/build-client-plugins.mjs --only antigravity --check
```

Validate the self-contained plugin strictly with Antigravity CLI:

```bash
agy plugin validate --strict --json ./client-plugins/antigravity/unitflow-mproto
```

Install into your global Antigravity CLI plugins:

```bash
agy plugin install ./client-plugins/antigravity/unitflow-mproto
agy plugin list
```

## Environment Variables (Optional Overrides)

| Variable | Default | Purpose |
| :--- | :--- | :--- |
| `UNITFLOW_MPROTO_SANDBOX_DIR` | `~/.cache/unitflow-mproto-sandboxes` | Persistent root for workflow sandboxes, SQLite control planes, and candidate snapshots |
| `UNITFLOW_MPROTO_REQUIRE_OS_SANDBOX` | `1` (Linux) | Fail closed if Linux `bwrap-emptyroot-netns` is unavailable |
| `UNITFLOW_MPROTO_STRICT_FILE_OPS` | `1` (Linux) | Route all file tools, manifests, diff previews, and exports through empty-root `bwrap` |
| `UNITFLOW_MPROTO_SERVER_BIN` | Bundled `vendor/mcp-unitflow` | Optional developer override for `mcp-unitflow-server.mjs` |
| `UNITFLOW_MPROTO_CONTROL_PORT` | Unset (`stdio` only) | Set a port (e.g. `8787`) or pass `--web-ui` to also serve the unified `unitflow-ui` HTTP/HTTPS Web Console & SSE API |
| `UNITFLOW_MPROTO_WEB_UI` | `1` when HTTP enabled | Set to `0` to expose API/SSE only without static Web UI routes |
| `UNITFLOW_MPROTO_UI_SECRET` | `UNITFLOW_MPROTO_ADMIN_TOKEN` or ephemeral random secret on `stderr` | Secret key for Web UI login (`POST /v1/auth/login` -> `HttpOnly; SameSite=Strict` `uf_ck` cookie cache); Settings page & mutations are strictly enforced to direct `127.0.0.1` / `::1` loopback only |
| `UNITFLOW_MPROTO_UI_THEME` | `antigravity` | Default Web UI aesthetic theme (`default`, `dsh`, `codex`, `chatgpt`, `antigravity`) |
| `UNITFLOW_MPROTO_TLS_CERT` / `KEY` / `CA` | Unset (HTTP) | Enable HTTPS TLS (adds `; Secure` flag on `uf_ck` cookies) |
| `UNITFLOW_MPROTO_MAX_TREE_BYTES` | `2147483648` (2 GiB) | Max total bytes hashed per workspace manifest scan (`1 MiB`..`8 GiB`, also runtime-configurable via `maxTreeBytes`) |
| `UNITFLOW_MPROTO_MAX_TREE_FILES` | `100000` | Max file count per workspace manifest scan (`100`..`500000`, also configurable via `maxTreeFiles`) |
| `UNITFLOW_MPROTO_MAX_TREE_DEPTH` | `48` | Max directory depth during materialization & manifest scan (`8`..`128`, also configurable via `maxTreeDepth`) |
| `UNITFLOW_MPROTO_RO_TOOLCHAIN_PATHS` | Unset (`[]`) | Local operator-only colon/comma-separated **already-expanded absolute** read-only host toolchain dirs for `bwrap` (e.g. `/opt/toolchains/node-22` or `/home/<user>/.nvm/versions/node/v22.19.0`; `~` is not auto-expanded, `$HOME`/system/secret dotdirs are rejected, and hard-locked `[]` in `remoteStrictMode`) |
| `UNITFLOW_MPROTO_SANDBOX_RETENTION_HOURS` | `72` | Retention window (`1`..`720` hours) for automatic terminal sandbox GC |
| `UNITFLOW_MPROTO_MAX_RETAINED_SANDBOXES` | `20` | Max retained terminal sandboxes (`1`..`200`) before automatic heavy-dir pruning |
| `UNITFLOW_MPROTO_AUTO_PRUNE_SANDBOXES` | `1` | Set to `0` to disable automatic post-export pruning of old terminal sandboxes |
