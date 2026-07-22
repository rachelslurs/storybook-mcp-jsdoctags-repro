// Minimal MCP client that calls the addon-mcp `get-documentation` tool over the
// Storybook dev server's /mcp endpoint and prints the returned markdown.
//
// Usage (with `npm run storybook` running in another terminal):
//   node probe.mjs example-button
//
// It performs the MCP Streamable-HTTP handshake (initialize -> initialized ->
// tools/call) and prints the exact text an MCP client / agent would receive.
const BASE = process.env.MCP_URL || 'http://localhost:6006/mcp';
const id = process.argv[2] || 'example-button';
let sessionId = null;
let rpcId = 0;

function parseBody(text, contentType) {
  if (contentType.includes('text/event-stream')) {
    const msgs = [];
    for (const line of text.split(/\r?\n/)) {
      if (line.startsWith('data:')) {
        const d = line.slice(5).trim();
        if (d) { try { msgs.push(JSON.parse(d)); } catch {} }
      }
    }
    return msgs.length === 1 ? msgs[0] : msgs;
  }
  try { return JSON.parse(text); } catch { return text; }
}

async function rpc(method, params, isNotification = false) {
  const body = { jsonrpc: '2.0', method, ...(params ? { params } : {}) };
  if (!isNotification) body.id = ++rpcId;
  const headers = {
    'Content-Type': 'application/json',
    Accept: 'application/json, text/event-stream',
  };
  if (sessionId) headers['Mcp-Session-Id'] = sessionId;
  const res = await fetch(BASE, { method: 'POST', headers, body: JSON.stringify(body) });
  const sid = res.headers.get('mcp-session-id');
  if (sid) sessionId = sid;
  return parseBody(await res.text(), res.headers.get('content-type') || '');
}

await rpc('initialize', {
  protocolVersion: '2025-06-18',
  capabilities: {},
  clientInfo: { name: 'probe', version: '0.0.0' },
});
await rpc('notifications/initialized', {}, true);

const result = await rpc('tools/call', { name: 'get-documentation', arguments: { id } });
const text = result?.result?.content?.[0]?.text ?? JSON.stringify(result, null, 2);
console.log(text);
