# Fleet MCP (client guide)

Connect an external agent or a small TypeScript client to the **read-only** Fleet MCP endpoint for GPS24h / MG Control.

This repository is **documentation and a sample client only**. It does not include the server. The server scopes every response to the vehicles already assigned to the account that owns the token.

Privacy: [https://gps24h.cl/privacidad](https://gps24h.cl/privacidad) (version **2.1** or later).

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

- URL: `$MCP_URL`
- Header: `Authorization: Bearer $MCP_TOKEN`

After connecting, call `tools/list`. Do not hard-code tool schemas from this README if the server returns a different list.

Example Cursor-style MCP config (replace values; do not commit secrets):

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

Product and privacy questions: [https://gps24h.cl/privacidad](https://gps24h.cl/privacidad) and the contact details on that page.
