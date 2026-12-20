# UnitFlow M-Proto — Antigravity Client Adapter (10-Slot Version Cluster)

Self-contained Level-2 Antigravity CLI / IDE plugin bundling `UnitFlowCore`, `mcp-unitflow`, and `unitflow-ui` with zero hardcoded host paths and **10 long-span compatibility slots** covering Antigravity `1.0.0` through `1.6.x`.

## 1. Choose Your Version Slot

Check your installed Antigravity version (`agy --version`) and select the matching archive from `dist/lines/` (see `dist/lines/ANTIGRAVITY-COMPATIBILITY.json` and `dist/lines/SHA256SUMS.json`):

| Slot | Antigravity Range | Anchor Version | Default MCP Spec | Key Slot Adaptations |
| :---: | :--- | :---: | :---: | :--- |
| `0` | `>=1.6.0 <1.7.0` | `1.6.1` | `2025-11-25` | Agent Plugins 1.1.0, `author` metadata, short `uf` MCP key |
| `1` | `>=1.5.25 <1.6.0` | `1.5.32` | `2025-11-25` | 64-char MCP prefix gate (`uf` key), `author` metadata |
| `2` | `>=1.5.14 <1.5.25` | `1.5.24` | `2025-06-18` | Modern plugin manifest + inline Node bootstrap |
| `3` | `>=1.5.6 <1.5.14` | `1.5.13` | `2025-06-18` | Controls era + inline Node bootstrap |
| `4` | `>=1.5.0 <1.5.6` | `1.5.5` | `2025-06-18` | `PLUGIN_ROOT` transition era + inline Node bootstrap |
| `5` | `>=1.4.6 <1.5.0` | `1.4.12` | `2025-06-18` | Kebab-case & `author` validation (`1.4.8+`) |
| `6` | `>=1.4.0 <1.4.6` | `1.4.5` | `2025-06-18` | Pre-`author` manifest format |
| `7` | `>=1.3.0 <1.4.0` | `1.3.6` | `2025-03-26` | Early `/plugin` marketplace era |
| `8` | `>=1.2.0 <1.3.0` | `1.2.17` | `2025-03-26` | Subagent MCP inheritance era |
| `9` | `>=1.0.0 <1.2.0` | `1.1.28` | `2024-11-05` | Strict legacy `2024-11-05` (`legacyTextOnly=true`) |

## 2. Install & Validate

Unpack your matching `.tgz` into your Antigravity plugins directory (for example `~/.gemini/config/plugins/unitflow-mproto/`):

```bash
mkdir -p ~/.gemini/config/plugins/unitflow-mproto
tar -xzf unitflow-mproto-antigravity-0.1.0-rc20.tgz \
  -C ~/.gemini/config/plugins/unitflow-mproto --strip-components=1

# Inspect embedded compatibility receipt
node ~/.gemini/config/plugins/unitflow-mproto/bin/launch-mcp-unitflow.mjs --print-compat

# Optional: validate with Antigravity CLI
agy plugin validate ~/.gemini/config/plugins/unitflow-mproto
```

## 3. Optional Companion Web UI

By default, the plugin runs pure **stdio MCP** (no ports opened). To enable the unified Companion Web UI with the `antigravity` theme, set the following environment variables in `mcp_config.json` (or your environment):

```json
{
  "UNITFLOW_MPROTO_WEB_UI": "1",
  "UNITFLOW_MPROTO_CONTROL_PORT": "8787",
  "UNITFLOW_MPROTO_UI_SECRET": "replace-with-strong-secret-key"
}
```

Settings and mutations are strictly restricted to direct `127.0.0.1` / `::1` loopback connections; remote visitors remain read-only viewers after secret-key login (`uf_ck` HttpOnly cookie).

## 4. Rebuild & Verify (Maintainers)

From the repository root:

```bash
node ./scripts/pack-line.mjs --all
node ./scripts/pack-line.mjs --all --check
node ./scripts/verify-cluster.mjs
```

## Verification Scope

- All 10/10 unpacked slot tarballs verified live over stdio MCP JSON-RPC 2.0 (25 tools + protocol fallback + `legacyTextOnly` on slot 9) and passed `agy plugin validate` on `agy 1.6.1` (Linux x64).
- Historical Antigravity `1.0–1.5` installers are not publicly archived; slots `1–9` are verified via contract/manifest schema, `agy plugin validate`, and live unpacked stdio MCP execution.
