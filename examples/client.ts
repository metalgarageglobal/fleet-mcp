/**
 * Minimal Fleet MCP client (JSON-RPC over HTTPS).
 *
 * Requires MCP_URL and MCP_TOKEN in the environment.
 * Never commit real credentials.
 */

type JsonRpcSuccess = {
  jsonrpc: "2.0";
  id: number | string;
  result: unknown;
};

type JsonRpcError = {
  jsonrpc: "2.0";
  id: number | string | null;
  error: { code: number; message: string };
};

async function mcpCall(
  url: string,
  token: string,
  method: string,
  params?: Record<string, unknown>,
  id = 1
): Promise<unknown> {
  const body: Record<string, unknown> = {
    jsonrpc: "2.0",
    id,
    method,
  };

  if (params !== undefined) {
    body.params = params;
  }

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  });

  if (response.status === 401 || response.status === 403 || response.status === 503) {
    const text = await response.text();
    throw new Error(`HTTP ${response.status}: ${text}`);
  }

  const payload = (await response.json()) as JsonRpcSuccess | JsonRpcError;

  if ("error" in payload) {
    throw new Error(`JSON-RPC ${payload.error.code}: ${payload.error.message}`);
  }

  return payload.result;
}

async function main(): Promise<void> {
  const url = process.env.MCP_URL;
  const token = process.env.MCP_TOKEN;

  if (!url || !token) {
    console.error("Set MCP_URL and MCP_TOKEN before running this example.");
    process.exit(1);
  }

  const init = await mcpCall(url, token, "initialize", {
    protocolVersion: "2024-11-05",
    capabilities: {},
    clientInfo: { name: "fleet-mcp-example", version: "1.0.0" },
  });
  console.log("initialize:", JSON.stringify(init, null, 2));

  const tools = (await mcpCall(url, token, "tools/list", {}, 2)) as {
    tools: Array<{ name: string }>;
  };
  console.log(
    "Tools:",
    tools.tools.map((tool) => tool.name).join(", ")
  );

  const devicesResult = await mcpCall(
    url,
    token,
    "tools/call",
    { name: "list_devices", arguments: {} },
    3
  );

  const content = (devicesResult as { content?: { text?: string }[] })?.content?.[0]?.text;
  if (content) {
    try {
      const parsed = JSON.parse(content) as {
        total?: number;
        returned?: number;
        truncated?: boolean;
      };
      console.log(
        `list_devices summary: total=${parsed.total} returned=${parsed.returned} truncated=${parsed.truncated}`
      );
    } catch {
      // fall through to full dump
    }
  }
  console.log("list_devices:", JSON.stringify(devicesResult, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
