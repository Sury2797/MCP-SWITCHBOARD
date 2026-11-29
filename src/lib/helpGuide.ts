import { getInstallCommand, getPlatformLabel, type PlatformId } from './platform';

export type HelpCategory =
  | 'Runtimes'
  | 'Transports'
  | 'Controls & Budget'
  | 'Security & Tray'
  | 'Troubleshooting';

export interface HelpTopic {
  id: string;
  category: HelpCategory;
  title: string;
  summary: string;
  bullets: string[];
  command?: string;
  commands?: Record<PlatformId, string>;
  commandLabel?: string;
  commandLabelWithOs?: boolean;
}

export const HELP_CATEGORIES: Array<'All' | HelpCategory> = [
  'All',
  'Runtimes',
  'Transports',
  'Controls & Budget',
  'Security & Tray',
  'Troubleshooting',
];

export function resolveTopicCommand(
  topic: HelpTopic,
  platform: PlatformId
): { command?: string; label?: string } {
  const command = topic.commands ? topic.commands[platform] : topic.command;
  if (!command) return {};
  const label = topic.commandLabelWithOs && topic.commandLabel
    ? `${topic.commandLabel} (${getPlatformLabel(platform)})`
    : topic.commandLabel;
  return { command, label };
}

export const HELP_TOPICS: HelpTopic[] = [
  {
    id: 'only-nodejs',
    category: 'Runtimes',
    title: 'I only have Node.js installed — what still works?',
    summary:
      'Node.js + npx (included with Node.js) is enough for 100% of local IDE connections and all JavaScript/TypeScript & remote HTTP/SSE MCP servers.',
    bullets: [
      'Local AI clients (Cursor, VS Code, Windsurf, Antigravity IDE, Kiro, Trae, Claude Desktop, Claude Code, Codex Desktop & CLI, Zed, JetBrains) connect locally over 127.0.0.1 — no Python or cloudflared needed.',
      'All npm-hosted STDIO servers (filesystem, sequential-thinking, github, playwright, etc.) run using npx right inside Node.js.',
      'All remote HTTP/SSE MCP servers (e.g. cloud SaaS MCP URLs) work directly with zero extra local runtimes.',
    ],
  },
  {
    id: 'python-uvx-optional',
    category: 'Runtimes',
    title: 'When do I actually need Python or uvx (uv)?',
    summary:
      'Python and uvx are completely optional. They are only used when you toggle ON a Python-based STDIO MCP server (like uvx mcp-server-fetch or a custom .py script).',
    bullets: [
      'If uvx/Python is not installed, Node.js servers, HTTP servers, the unified /mcp endpoint, and HTTPS Tunnels continue working normally.',
      'Installing uv automatically provides fast isolated Python tool environments via uvx without managing global pip packages.',
    ],
    commands: {
      win32: getInstallCommand('uv', 'win32'),
      darwin: getInstallCommand('uv', 'darwin'),
      linux: getInstallCommand('uv', 'linux'),
    },
    commandLabel: 'Install uv (includes uvx)',
    commandLabelWithOs: true,
  },
  {
    id: 'cloudflared-optional',
    category: 'Runtimes',
    title: 'When is cloudflared required vs not needed?',
    summary:
      'cloudflared is only required when you turn ON the top-bar HTTPS Tunnel switch for remote/web AI connectors.',
    bullets: [
      'Not needed for local IDEs or CLIs running on the same computer (they talk to http://127.0.0.1:8000/mcp).',
      'Required for cloud web apps (ChatGPT Web Connectors, Gemini Web, Claude.ai Web) or connecting from another device over HTTPS.',
      'Quick Tunnels work with zero Cloudflare account; Permanent Named Tunnels keep one fixed domain URL across restarts.',
    ],
    commands: {
      win32: getInstallCommand('cloudflared', 'win32'),
      darwin: getInstallCommand('cloudflared', 'darwin'),
      linux: getInstallCommand('cloudflared', 'linux'),
    },
    commandLabel: 'Install cloudflared',
    commandLabelWithOs: true,
  },
  {
    id: 'transports-explained',
    category: 'Transports',
    title: 'Streamable HTTP (/mcp) vs Legacy SSE (/sse) vs STDIO',
    summary:
      'MCP Switchboard aggregates every active server behind two local URLs and an optional STDIO bridge so you configure your AI client once.',
    bullets: [
      'Streamable HTTP (/mcp): Recommended modern standard used by Cursor, VS Code, Kiro, Trae, Claude Code, OpenCode, Codex Desktop & CLI, Gemini CLI, ChatGPT Web, and Gemini Web.',
      'Legacy SSE (/sse): Used by older MCP clients that only support Server-Sent Events.',
      'STDIO Bridge / Connectors (Claude Desktop): Supports both local claude_desktop_config.json (via npx -y mcp-remote) and native HTTPS Custom Connectors in Settings → Connectors.',
      'Upstream servers you add inside Switchboard can use STDIO (npx/uvx/node/python), Streamable HTTP, or Legacy SSE — all tools merge automatically.',
    ],
  },
  {
    id: 'memory-and-tokens',
    category: 'Controls & Budget',
    title: 'Zero Idle RAM & Context Token Budget',
    summary:
      'Keeping extra MCP servers switched OFF saves both system memory and your AI model context window.',
    bullets: [
      'OFF servers do not spawn child processes (0 MB RAM) and contribute 0 tool schemas (~0 tokens).',
      'Lean (<3,000 tokens): Optimal speed and accuracy across models. Moderate (3,000–10,000): Noticeable prompt overhead. High (>10k): Switch off unused servers.',
      'When you toggle any server ON/OFF or edit it, Switchboard emits live MCP tools/list_changed notifications to connected clients.',
      'Shortcuts: Ctrl/⌘+F searches servers, Ctrl/⌘+K adds an MCP server, and ? opens MCPS Connection & Help.',
    ],
  },
  {
    id: 'settings-and-tunnel-modes',
    category: 'Controls & Budget',
    title: 'Localhost vs Quick Tunnel vs Permanent Named Tunnel',
    summary:
      'Local IDEs/CLIs use http://127.0.0.1:8000/mcp permanently with no tunnel. Web connectors (Gemini, ChatGPT, Claude) require HTTPS via Quick Tunnel or a real Cloudflare domain.',
    bullets: [
      'Local PC apps (Cursor, VS Code, Antigravity IDE, Claude Code, Codex, Gemini CLI) connect permanently to http://127.0.0.1:8000/mcp — never put localhost into Permanent Domain.',
      'Quick Tunnel creates an instant *.trycloudflare.com/mcp URL with zero domain or account — ideal if you do not own a domain (rotates on restart; keep Close to system tray ON to keep it live).',
      'Permanent Named Tunnel requires a real domain you own on Cloudflare DNS routed to 127.0.0.1:8000 — you cannot invent an unowned .com or reuse a trycloudflare.com URL as permanent.',
      'If Optional Endpoint Bearer Token is set, enter it in Additional settings / Auth headers on web connectors, and leave Local Named Tunnel Name blank when using a Cloudflare Tunnel Token.',
    ],
  },
  {
    id: 'security-and-tray',
    category: 'Security & Tray',
    title: 'Loopback Security, Bearer Tokens & Background Tray',
    summary:
      'Designed with strict local isolation, OS-generated per-launch control authentication, and leak-proof process cleanup.',
    bullets: [
      'Switchboard binds exclusively to 127.0.0.1 (local machine only) unless you explicitly flip the HTTPS Tunnel switch ON.',
      'Set an Optional Bearer Token in Settings before turning ON a public HTTPS Tunnel so unauthorized callers receive 401 Unauthorized.',
      'Closing the window hides to the system tray (Windows, macOS, and Linux) when "Close to system tray" is enabled so servers and tunnels stay live; use Quit in the tray menu to stop everything cleanly.',
      'Secrets inside env vars, HTTP headers, and Cloudflare tokens are never logged and are spawned with minimal explicit handles.',
    ],
  },
  {
    id: 'troubleshoot-32000',
    category: 'Troubleshooting',
    title: 'Fixing "MCP error -32000: Connection closed" or PATH issues',
    summary:
      'Indicates a child MCP server exited before completing the initial MCP handshake.',
    bullets: [
      'Click "View Log" on the server row to see the exact stderr line (missing API key, bad folder path, network timeout, or missing binary).',
      'First-run "npx -y ..." servers download the npm package before responding — wait a few seconds or click Retry.',
      'Verify any folder argument (for example @modelcontextprotocol/server-filesystem path) actually exists and is readable.',
      'If you just installed Node.js, uvx, or cloudflared, click "Re-check" in System Diagnostics (Switchboard automatically scans system PATH, Homebrew /opt/homebrew/bin, ~/.local/bin, and Windows Registry).',
    ],
  },
];
