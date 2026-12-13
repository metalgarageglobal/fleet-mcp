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

### Vehicles and tracking (Conductor)

| Tool | Purpose |
|------|---------|
| `list_devices` | Vehicles assigned to the account (optional `query` name filter) |
| `get_latest_position` | Current position for one assigned vehicle (not route history); includes `maps` when coordinates exist |
| `reverse_geocode` | Latitude/longitude → readable address + `maps` |
| `get_kilometers` | Distance driven in a date range (max **7 days**); `distance_km` |
| `list_trips` | Trips in a date range (max 7 days, capped) |
| `list_stops` | Stops in a date range (max 7 days, capped) |
| `list_events` | Events in a date range (max 7 days, capped) |
| `list_drivers` | Drivers for the account, or drivers linked to one `device_id` |
| `list_geofences` | Geofences by id/name/description (no geometry) |

### Fleet documents and maintenance (Administrador)

| Tool | Purpose |
|------|---------|
| `list_expiring_documents` | Documents expiring within N days (1–90); metadata only |
| `list_upcoming_alerts` | Upcoming document/maintenance expiry digest |
| `list_maintenance_records` | Maintenance records for assigned vehicles (optional `days`) |
| `list_alerts` | Configured expiry alerts for assigned entities |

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

After connecting, call `tools/list`. Do not hard-code tool schemas from this README if the server returns a different list.

> **Note:** Cursor / Grok Build docs sometimes show `http://localhost:3000/mcp` as a generic remote-MCP example. That path is **not** Fleet MCP. Use the HTTPS URL you were given (`…/api/mcp`).

### MCP clients

| Client | Notes |
|--------|--------|
| **Grok Build (formerly Cursor)** | Remote MCP in `mcp.json` with URL + `Authorization` Bearer. See [Grok Build / Cursor](#grok-build--cursor) below. |
| **Claude Desktop** | Same idea in the product’s MCP config. |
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
5. In **Settings → MCP** (or Customize), confirm `fleet` is connected / green.
6. In Agent chat, ask something like “list my vehicles” so it can call `list_devices`.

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
- Do not paste live coordinates, plates, or tokens into public issues or this repository.

## Support

- Setup (Spanish): [https://gps24h.cl/mcp#setup](https://gps24h.cl/mcp#setup)
- Privacy and contact: [https://gps24h.cl/privacidad](https://gps24h.cl/privacidad)
