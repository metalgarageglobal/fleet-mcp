# Fleet MCP (client guide)

Connect an external agent or a small TypeScript client to the **read-only** Fleet MCP endpoint for GPS24h / MG Control.

This repository is **documentation and a sample client only**. It does not include the server. The server scopes every response to the vehicles already assigned to the account that owns the token.

Product overview and setup UI (Spanish): [https://gps24h.cl/mcp#setup](https://gps24h.cl/mcp#setup)  
Privacy: [https://gps24h.cl/privacidad](https://gps24h.cl/privacidad) (version **2.1** or later).

## How to set up

1. **Activate access** — Contact GPS24h (email / WhatsApp on [gps24h.cl/mcp](https://gps24h.cl/mcp)). You receive `MCP_URL` and a personal, revocable bearer token (Pro+ custom integration). Access is off until issued.
2. **Configure your MCP client** — Add a remote MCP server with that URL and header `Authorization: Bearer <token>`. See [Connect from an agent](#connect-from-an-agent) below.
3. **Ask about your fleet** — Natural-language questions (kilometers, expiring documents, latest position). The agent calls tools; you only see vehicles assigned to your account.

Auth is **Bearer token**, not OAuth. Do not commit live URLs or tokens.

## What you get

Thirteen read-only tools. Every call is limited to devices, drivers, geofences, and fleet records already assigned to the token’s account.

### Vehicles and tracking (Conductor)

| Tool | Purpose |
|------|---------|
| `list_devices` | Vehicles assigned to the account (optional `query` name filter). `total` is the full match count; the `devices` array may be truncated (`returned` / `truncated`)—narrow with `query`. `unique_id` is masked (`****` + last 4) |
| `get_latest_position` | Current position for one assigned vehicle (not route history); includes `maps` when coordinates exist; includes `report` (MG Control route deep link) |
| `reverse_geocode` | Latitude/longitude → readable address + `maps` |
| `get_kilometers` | Distance driven in a date range (max **7 days**); `distance_km`; includes `report` (summary deep link) |
| `list_trips` | Trips in a date range (max 7 days, capped); includes `report` (trips deep link) |
| `list_stops` | Stops in a date range (max 7 days, capped); includes `report` (stops deep link) |
| `list_events` | Events in a date range (max 7 days, capped); includes `report` (events deep link) |
| `list_drivers` | Drivers for the account, or drivers linked to one `device_id`; `unique_id` is masked (`****` + last 4) |
| `list_geofences` | Geofences by id/name/description (no geometry) |

### Fleet documents and maintenance (Administrador)

| Tool | Purpose |
|------|---------|
| `list_expiring_documents` | Documents expiring within N days (1–90); metadata only |
| `list_upcoming_alerts` | Upcoming document/maintenance expiry digest |
| `list_maintenance_records` | Maintenance records for assigned vehicles (optional `days`) |
| `list_alerts` | Configured expiry alerts for assigned entities |

### Common tool arguments

| Argument | Used by | Notes |
|----------|---------|--------|
| `device_id` | position, km, trips, stops, events, drivers | Integer from `list_devices` (`id`) |
| `from` / `to` | km, trips, stops, events | ISO-8601 with timezone offset (e.g. `2026-12-13T00:00:00-03:00`); max span **7 days** |
| `query` | `list_devices` | Optional case-insensitive name filter (max 80 chars). Use when `truncated` is true or to resolve a named vehicle |
| `days` | expiring documents, maintenance | 1–90 |
| `latitude` / `longitude` | `reverse_geocode` | WGS84 |

Report tools also return a top-level `report` string: an absolute MG Control URL (`/reports?type=…&deviceId=…[&from=&to=]&autoGenerate=true`). Share it when answering so the user can open the same view in the app (they must be logged in; the MCP token does not authenticate the browser).

After connecting, call `tools/list` on the live server. Prefer that list over hard-coding schemas from this README.

The integration is **off by default** on the server. A customer activates it with a **personal, revocable** bearer token. Revoking the token cuts access immediately.

Metal Garage Global does **not** sell this data and does **not** use these queries to train AI models. If your agent runs outside Chile, that transfer is described in the privacy policy and happens only by your instruction for the contracted monitoring service.

## Credentials

You receive two values out of band (never commit them):

- `MCP_URL` — HTTPS endpoint (placeholder in this repo)
- `MCP_TOKEN` — bearer token bound to one account

```bash
export MCP_URL="https://example.invalid/api/mcp"
export MCP_TOKEN="your-token-here"
```

## Connect from an agent

Configure a remote MCP server with:

- URL: `$MCP_URL` (always ends in **`/api/mcp`**, not `/mcp`)
- Header: `Authorization: Bearer $MCP_TOKEN`

> **Note:** Cursor / Grok Build docs sometimes show `http://localhost:3000/mcp` as a generic remote-MCP example. That path is **not** Fleet MCP. Use the HTTPS URL you were given (`…/api/mcp`).

### MCP clients

| Client | Notes |
|--------|--------|
| **Grok Build (formerly Cursor)** | Remote MCP in `mcp.json` with URL + `Authorization` Bearer. See [Grok Build / Cursor](#grok-build--cursor) below. |
| **Grok Bot** | Phone app, once that remote server is connected. See [On a phone](#on-a-phone). |
| **Claude** | Desktop uses the product’s MCP config. The phone app is shown in [On a phone](#on-a-phone). |
| **ChatGPT** | Use a connector / custom app that supports remote MCP with a bearer. |
| **TypeScript script** | Use this repo’s sample (`examples/client.ts`). |
| **Other** | Any HTTP MCP client: URL + Bearer. Methods `initialize`, `tools/list`, `tools/call`. |

### Grok Build / Cursor

1. Get `MCP_URL` and `MCP_TOKEN` from GPS24h (or, on a demo/lab instance, from whoever runs `php artisan mcp:issue-token`).
2. Open **global** config `~/.cursor/mcp.json` (all projects) or **project** config `.cursor/mcp.json` (this workspace only).
3. Add a remote server entry. Prefer an environment variable so the token is not stored in the file:

```json
{
  "mcpServers": {
    "fleet": {
      "url": "https://example.invalid/api/mcp",
      "headers": {
        "Authorization": "Bearer ${env:FLEET_MCP_TOKEN}"
      }
    }
  }
}
```

```bash
export FLEET_MCP_TOKEN='your-token-here'
```

Inline token (local only; do not commit):

```json
{
  "mcpServers": {
    "fleet": {
      "url": "https://example.invalid/api/mcp",
      "headers": {
        "Authorization": "Bearer YOUR_TOKEN"
      }
    }
  }
}
```

4. **Fully restart** Grok Build / Cursor after changing `mcp.json` or exporting a new env var (`envFile` is **not** used for remote `url` servers).
5. In **Settings → Customize → MCPs**, confirm `fleet` is **Connected** (green) with tools enabled:

![Connected MCP servers including fleet (13 tools)](docs/assets/mcp-connected.webp)

6. Open the `fleet` entry to review the tool list and write permissions (Fleet MCP is read-only on the server; client “Writes” settings do not grant mutating fleet APIs):

![Configure fleet: Connected status and tool list](docs/assets/mcp-configure-fleet.webp)

7. In Agent chat, ask in natural language. The agent discovers tools and calls them for you:

![Agent listing vehicles and answering daily kilometers via fleet MCP](docs/assets/mcp-agent-chat.webp)

### On a phone

The same questions work in the phone apps after the remote MCP server is connected.

**Grok Bot** — the agent answers where the units are and groups the fleet by country and vehicle type:

![Grok Bot on a phone: latest positions grouped by country and vehicle type](docs/assets/grok-bot-2.webp)

**Claude** — the chat shows the Gps24h MCP call and a table of vehicles in Chile and Argentina by type:

![Claude on a phone: vehicles grouped by country and type via Gps24h MCP](docs/assets/claude.webp)

### Example prompts

| You ask | Typical tools |
|---------|----------------|
| “List the vehicles on my account” | `list_devices` |
| “How many km has the Subaru Outback driven today?” | `list_devices` → `get_kilometers` |
| “Where is device 27 right now?” | `get_latest_position` (optional `reverse_geocode`) |
| “Trips for that vehicle since Monday” | `list_trips` |
| “Documents expiring in the next 30 days” | `list_expiring_documents` |
| “Upcoming maintenance / expiry alerts” | `list_upcoming_alerts` / `list_alerts` |

Smoke test without the IDE:

```bash
curl -sS -X POST "$MCP_URL" \
  -H "Authorization: Bearer $MCP_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
```

| Response | Likely cause |
|----------|----------------|
| `503` | Server has `MCP_ENABLED=false` |
| `401` | Missing/invalid token |
| `200` + tool list | Endpoint OK; fix IDE config if Cursor still fails |
| Connection error | Wrong host, TLS, or firewall |

If the IDE fails after a good `curl`, open **Output → MCP Logs**.

Exact config keys depend on your agent product. The protocol methods are standard MCP over HTTP JSON-RPC: `initialize`, `tools/list`, `tools/call`.

## TypeScript sample

```bash
npm install
cp .env.example .env   # set MCP_URL and MCP_TOKEN
npm run example
```

The sample (`examples/client.ts`) uses MCP method names over HTTPS JSON-RPC (`initialize`, `tools/list`, `tools/call`), lists tools, and calls `list_devices`. Agent hosts that speak MCP HTTP can use the same URL and bearer header.

## Security expectations

- Use HTTPS only.
- Treat the token like a password; rotate or revoke it if it leaks.
- The server must refuse device ids that are not assigned to the token’s account — even if a model invents them.
- Device/driver `unique_id` values in tool responses are masked (`****` + last 4). Phone numbers are not returned. Use `id` / `device_id` to identify vehicles.
- Do not paste live coordinates, plates, or tokens into public issues or this repository.

## Support

- Setup (Spanish): [https://gps24h.cl/mcp#setup](https://gps24h.cl/mcp#setup)
- Privacy and contact: [https://gps24h.cl/privacidad](https://gps24h.cl/privacidad)
