<div align="center">
  <img src="public/app-icon.png" alt="MCP Switchboard Icon" width="92" height="92" />
  <h1>MCP Switchboard</h1>
  <p>
    <strong>Setup once. Connect any IDE or AI agent. Zero idle token bloat.</strong><br />
    Universal desktop MCP switchboard (<strong>Streamable HTTP</strong>, <strong>Legacy SSE</strong>, <strong>STDIO bridge</strong> &amp; <strong>Cloudflare Tunnel</strong>) for <strong>27+ AI IDEs, CLIs &amp; Web Connectors</strong>.
  </p>

  <p>
    <a href="https://github.com/Sury2797/MCP-SWITCHBOARD/releases">
      <img src="https://img.shields.io/github/v/release/Sury2797/MCP-SWITCHBOARD?style=flat-square&label=release&color=0ea5e9" alt="Latest Release" />
    </a>
    <a href="https://github.com/Sury2797/MCP-SWITCHBOARD/actions/workflows/release.yml">
      <img src="https://img.shields.io/github/actions/workflow/status/Sury2797/MCP-SWITCHBOARD/release.yml?style=flat-square&label=release%20CI" alt="Release CI Status" />
    </a>
    <img src="https://img.shields.io/badge/platforms-Windows%20%C2%B7%20macOS%20%C2%B7%20Linux-64748b?style=flat-square" alt="Platforms: Windows, macOS, Linux" />
    <img src="https://img.shields.io/badge/tauri-v2-24C8DB?style=flat-square&logo=tauri&logoColor=white" alt="Tauri v2" />
    <img src="https://img.shields.io/badge/svelte-5%20%C2%B7%20TypeScript-FF3E00?style=flat-square&logo=svelte&logoColor=white" alt="Svelte 5 + TypeScript" />
    <img src="https://img.shields.io/badge/node-20%2B-339933?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node.js 20+" />
  </p>

  <p>
    <a href="#windows">
      <img src="https://img.shields.io/badge/Windows-Installers-0078D4?style=for-the-badge&logo=windows&logoColor=white" alt="Go to Windows Downloads" />
    </a>
    <a href="#macos">
      <img src="https://img.shields.io/badge/macOS-Apple_Silicon_%26_Intel-18181b?style=for-the-badge&logo=apple&logoColor=white" alt="Go to macOS Downloads" />
    </a>
    <a href="#linux">
      <img src="https://img.shields.io/badge/Linux-AppImage_%C2%B7_.deb_%C2%B7_.rpm-E95420?style=for-the-badge&logo=linux&logoColor=white" alt="Go to Linux Downloads" />
    </a>
  </p>

  <p>
    <a href="#why-mcp-switchboard">Features</a> &nbsp;·&nbsp;
    <a href="#quick-start">Quick Start</a> &nbsp;·&nbsp;
    <a href="#downloads">Downloads</a> &nbsp;·&nbsp;
    <a href="#architecture">Architecture</a> &nbsp;·&nbsp;
    <a href="#configuration--examples">Configuration</a> &nbsp;·&nbsp;
    <a href="#security-model">Security</a> &nbsp;·&nbsp;
    <a href="#development--ci">Development</a>
  </p>
</div>

---

## Why MCP Switchboard?

| Challenge | With MCP Switchboard |
| :--- | :--- |
| **Context bloat & wasted RAM** from dozens of always-on MCP schemas | Toggle servers per task — disabled (`OFF`) servers exit completely (**0 MB RAM**, **0 input tokens**), while active changes broadcast live `notifications/tools/list_changed`. |
| **Re-configuring every IDE, CLI & web app** | Point **Cursor, VS Code, Windsurf, Antigravity IDE, Claude Code, Codex CLI, Gemini CLI, Zed, JetBrains, Claude Desktop, ChatGPT, Gemini**, and more once to `/mcp` or `/sse`. |
| **STDIO-only tools vs. HTTPS web connectors** | Multiplexes local STDIO (`npx`, `uvx`, `python`, binaries) and remote HTTP/SSE servers behind one local loopback hub plus a 1-click **Cloudflare HTTPS Tunnel** with optional Bearer token protection. |
| **Insecure local bridges & zombie child processes** | Uses a 256-bit OS-CSPRNG `X-Switchboard-Token` on `/api/*`, blocks tunneled/foreign origins (`403`), keeps secrets out of process args, and reaps child process trees cleanly on exit. |

### Highlights

- **3-Step Interactive Onboarding:** Live sandbox topology diagram, automated local runtime diagnostics (**Required vs. Optional** clarity), and 1-click client setup with a live `tools/list` endpoint probe. Re-open anytime via **MCPS Connection** or set **Open on Onboarding screen at launch** in Settings.
- **MCPS Connection & Built-in A–Z Help:** Dedicated presets, terminal commands, and OS config paths for **27 AI clients** (`IDE`, `CLI Agent`, `Desktop & Web`, `Universal`), live **System Diagnostics**, and a searchable **Help & FAQ** center inside the app.
- **Cross-Platform System Tray:** Keep servers and tunnels running cleanly in the background with tray quick actions (**Open**, **Start/Stop HTTPS Tunnel**, **Quit**) across Windows, macOS (template icon), and Linux.
- **Precision Desktop UI:** Bundled offline variable typography (`Plus Jakarta Sans` + `JetBrains Mono`), adaptive vector brand icons for AI clients & MCP servers, live log/tool inspection modals, and a circular View Transitions light/dark theme toggle.

---

## Architecture

```mermaid
flowchart LR
  UI["Tauri v2 WebView<br/>(Svelte 5 + Strict TS)"] -- "X-Switchboard-Token<br/>/api/* & /api/events" --> Sidecar["Node.js Sidecar (server.cjs)<br/>127.0.0.1:8000–8010"]
  Rust["Rust Host Shell (lib.rs)<br/>OS CSPRNG Token · Tray · OTA Updater"] -- "Spawns, Monitors & Reaps" --> Sidecar
  Remote["Web / Remote Clients<br/>(Gemini, ChatGPT, Claude Web)"] -- "HTTPS (/mcp, /sse)<br/>/api/* Blocked (403)" --> Tunnel["cloudflared Tunnel<br/>Quick or Named (TUNNEL_TOKEN)"]
  Local["Local Clients<br/>(Cursor, VS Code, Claude Code, CLI)"] -- "http://127.0.0.1:8000/mcp" --> Sidecar
  Tunnel --> Sidecar
  Sidecar -- "STDIO / Streamable HTTP / SSE" --> Servers["Upstream MCP Servers<br/>(npx, uvx, python, remote URLs)"]
```

<details>
<summary><strong>How Multiplexing, Token Budgeting & Live Sync Work</strong></summary>

1. **Tool Namespacing:** Active upstream tools are exposed cleanly as `<serverName>__<toolName>` (sanitized for cross-client compatibility) and routed dynamically to the owning MCP server session on `tools/call`.
2. **Live Capability Broadcasts:** Whenever any server connects, stops, or errors, the sidecar emits `notifications/tools/list_changed`, `prompts/list_changed`, and `resources/list_changed` to connected MCP clients and streams state updates (`GET /api/events`) to the UI.
3. **Token Budget Meter:** Estimates schema overhead (`Math.ceil(JSON.stringify(tools).length / 4)`) per server and across the active hub: **Lean** (`< 3,000`), **Moderate** (`3,000–10,000`), and **High** (`> 10,000`).
4. **Fast Startup Discovery:** Windows Registry/user PATH synchronization runs asynchronously after the HTTP listener binds `127.0.0.1:8000`, and Tauri connects via direct port handoff with parallel loopback fallback.

</details>

---

## Quick Start

### Prerequisites

> **Only have Node.js?** You are already set for **all 27 local AI clients**, npm (`npx`) MCP servers, and remote HTTP/SSE MCP servers. `uvx`/Python and `cloudflared` are **100% optional**.

| Runtime | Status | Purpose | Install Command |
| :--- | :--- | :--- | :--- |
| **Node.js 20+** | **Required** | Runs the bundled MCP Switchboard sidecar engine and Node.js servers (includes `npx`) | Windows: `winget install OpenJS.NodeJS.LTS` · macOS: `brew install node` · Linux: NodeSource / distro LTS |
| **npx** | Optional *(bundled with Node)* | Launches npm-hosted STDIO MCP packages (`filesystem`, `github`, `playwright`, etc.) | Included automatically with Node.js |
| **uvx (`uv`) / Python** | Optional | Only needed for Python STDIO MCP servers (e.g. `uvx mcp-server-fetch` or local `.py` scripts) | Windows: `winget install --id astral-sh.uv` · macOS: `brew install uv` · Linux: `curl -LsSf https://astral.sh/uv/install.sh \| sh` |
| **cloudflared** | Optional | Only needed when turning **ON** the public HTTPS Tunnel for remote/web clients | Windows: `winget install --id Cloudflare.cloudflared` · macOS: `brew install cloudflared` · Linux: `cloudflared` package |

### Platform Installers & Persistent Config Locations

<a id="downloads"></a>

| Platform | Download | Persistent Config Path |
| :--- | :--- | :--- |
| **Windows (`x64`)** | <a href="#windows"><img src="https://img.shields.io/badge/Windows-Setup_.exe_%26_.msi-0078D4?style=flat-square&logo=windows&logoColor=white" alt="Windows Downloads" /></a> <a href="https://github.com/Sury2797/MCP-SWITCHBOARD/releases/latest"><img src="https://img.shields.io/badge/Latest-GitHub_Release-0284c7?style=flat-square" alt="Latest Windows Release" /></a> | `%APPDATA%\com.mcpswitchboard.desktop\mcp-switchboard.json` |
| **macOS (`ARM64` &amp; `x64`)** | <a href="#macos"><img src="https://img.shields.io/badge/macOS-ARM64_%26_x64_.dmg-18181b?style=flat-square&logo=apple&logoColor=white" alt="macOS Downloads" /></a> <a href="https://github.com/Sury2797/MCP-SWITCHBOARD/releases/latest"><img src="https://img.shields.io/badge/Latest-GitHub_Release-3f3f46?style=flat-square" alt="Latest macOS Release" /></a> | `~/Library/Application Support/com.mcpswitchboard.desktop/mcp-switchboard.json` |
| **Linux (`x64`)** | <a href="#linux"><img src="https://img.shields.io/badge/Linux-.AppImage_%C2%B7_.deb_%C2%B7_.rpm-E95420?style=flat-square&logo=linux&logoColor=white" alt="Linux Downloads" /></a> <a href="https://github.com/Sury2797/MCP-SWITCHBOARD/releases/latest"><img src="https://img.shields.io/badge/Latest-GitHub_Release-c2410c?style=flat-square" alt="Latest Linux Release" /></a> | `~/.config/com.mcpswitchboard.desktop/mcp-switchboard.json` |
| **Signed OTA Feed** | <a href="https://github.com/Sury2797/MCP-SWITCHBOARD/releases/latest/download/latest.json"><img src="https://img.shields.io/badge/latest.json-Minisign_Verified-10b981?style=flat-square" alt="Signed Updater Feed" /></a> | Checked automatically on startup &amp; in Settings |

#### <a id="windows"></a>Windows (`x64`)

- Pick `*_x64-setup.exe` (recommended per-user installer for UAC-free OTA updates) or `*_x64_en-US.msi` from [Latest Release](https://github.com/Sury2797/MCP-SWITCHBOARD/releases/latest).
- Per-user installs live under `%LOCALAPPDATA%\MCP Switchboard\`. Runtime discovery checks `HKCU` + `HKLM` Registry `PATH`, `NVM_SYMLINK`, `Volta`, `Scoop`, and Python `3.x` installs while suppressing child console windows (`CREATE_NO_WINDOW`).

#### <a id="macos"></a>macOS (`aarch64` Apple Silicon &amp; `x64` Intel)

- Pick `*_aarch64.dmg` (Apple Silicon) or `*_x64.dmg` (Intel) from [Latest Release](https://github.com/Sury2797/MCP-SWITCHBOARD/releases/latest) and drag **MCP Switchboard.app** to Applications.
- Finder/Dock launches automatically resolve `/opt/homebrew/bin`, `/usr/local/bin`, `~/.volta/bin`, `~/.local/share/fnm`, and `~/.nvm/versions/node`.

#### <a id="linux"></a>Linux (`x64` / `amd64`)

- Pick `*_amd64.AppImage`, `*_amd64.deb`, or `*.x86_64.rpm` from [Latest Release](https://github.com/Sury2797/MCP-SWITCHBOARD/releases/latest) (built on Ubuntu 22.04 with WebKitGTK 4.1).
- Desktop launches automatically append `~/.local/bin`, `~/.cargo/bin`, `~/.volta/bin`, and `/usr/local/bin` to `PATH`.

### Connect Your Clients Once

1. Launch **MCP Switchboard** and complete (or **Skip**) the **3-step Onboarding**.
2. Click **Add MCP** (`Ctrl+K` / `Cmd+K`) to paste JSON from **Claude Desktop, Cursor, VS Code (`servers`), Zed (`context_servers`), OpenCode (`mcp`), Windsurf**, or add any STDIO / Streamable HTTP / SSE server using the form.
3. Open **Guide** (`?` → **MCPS Connection**) and pick your client:
   - **IDEs & CLI Agents (27 presets):** Copy the ready-to-paste config or CLI command pointing once to `http://127.0.0.1:8000/mcp` (or `http://127.0.0.1:8000/sse` for legacy SSE).
   - **STDIO-only Apps (e.g. Claude Desktop):** Use `npx -y mcp-remote http://127.0.0.1:8000/mcp` or the bundled `server.cjs --stdio` bridge.
   - **Remote / Web Clients (ChatGPT, Gemini, Claude Web):** Flip the **HTTPS Tunnel** switch **ON**, optionally generate a **Bearer Token** in Settings, and copy your `https://.../mcp` URL.
4. Click **Test Live** anytime to execute a real `tools/list` probe against your endpoint.

---

## Configuration & Examples

Imported servers start with `enabled: false` so you can verify commands and credentials before spawning anything.

<details>
<summary><strong>Sample <code>mcpServers</code> JSON (Local STDIO + Remote Streamable HTTP)</strong></summary>

```json
{
  "mcpServers": {
    "filesystem": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-filesystem", "/path/to/allowed/dir"]
    },
    "fetch": {
      "command": "uvx",
      "args": ["mcp-server-fetch"]
    },
    "github-remote": {
      "transport": "streamableHttp",
      "url": "https://api.githubcopilot.com/mcp/",
      "headers": {
        "Authorization": "Bearer YOUR_TOKEN"
      }
    }
  }
}
```

</details>

<details>
<summary><strong>Settings &amp; Cloudflare Tunnel Options</strong></summary>

- **Quick Tunnel (default):** Zero Cloudflare account needed; spawns `cloudflared tunnel --no-autoupdate --url http://127.0.0.1:<port>` for an instant `https://*.trycloudflare.com/mcp` URL.
- **Permanent Named Tunnel:** Configure a **Permanent Domain** (`https://mcp.yourdomain.com/mcp`) and either a **Cloudflare Tunnel Token** (passed via `TUNNEL_TOKEN` env var, never exposed in CLI args) or a local tunnel name.
- **Local Listener Port:** Configurable within `8000–8010` with automatic fallback if a port is occupied.
- **Optional Endpoint Bearer Token:** Requires `Authorization: Bearer <token>` on `/mcp`, `/sse`, and `/messages` (recommended whenever sharing a tunnel URL).
- **Tray & Launch Preferences:** Toggle **Close to system tray**, **Auto-start Cloudflare Tunnel on launch**, and **Open on Welcome / Onboarding screen at launch**.

</details>

### Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `Ctrl+K` / `Cmd+K` | Open **Add MCP Server** modal |
| `Ctrl+F` / `Cmd+F` or `/` | Focus server search filter |
| `?` | Open **MCPS Connection** modal (Clients, Diagnostics &amp; Help FAQ) |
| `Escape` | Close active modal or dropdown |

---

## Security Model

MCP Switchboard separates its local desktop Control Plane (`/api/*`) from its public MCP transport (`/mcp`, `/sse`, `/messages`):

| Surface | Binding & Auth | Protections Enforced |
| :--- | :--- | :--- |
| **Control API** (`/api/*`, `/api/events`) | `127.0.0.1:8000–8010` only · **256-bit OS-CSPRNG** `X-Switchboard-Token` (`getrandom` + `timingSafeEqual`) | Rejects Cloudflare/proxy headers (`cf-ray`, `cf-connecting-ip`, `x-forwarded-for`, `x-forwarded-host`, `x-real-ip`, `via`, `forwarded` → `403`), non-local `Host` headers (`403`), and untrusted `Origin` headers (`403`). |
| **Health Endpoint** (`/health`) | Loopback discovery · Local-origin CORS only | Omits tunnel `publicUrl` and process `pid` from unauthenticated responses so external sites cannot probe active tunnels. |
| **MCP Endpoints** (`/mcp`, `/sse`, `/messages`) | Local loopback + optional Cloudflare HTTPS Tunnel | Exposes tools/prompts/resources only for enabled servers, enforces optional `Bearer` token auth, and bounds active HTTP/SSE sessions (`64` max) and UI SSE listeners (`32` max). |
| **Config & Process Hygiene** | `configStore.js` &amp; `tunnelManager.js` | Validates server names (`__proto__`/`constructor`/`prototype` blocked), restricts remote URLs to `http:`/`https:`, validates disk-loaded config on startup, passes `TUNNEL_TOKEN` via env, writes config atomically (`0o600` on Unix), and terminates child trees cleanly. |
| **WebView & Signed OTA** | [`tauri.conf.json`](src-tauri/tauri.conf.json) &amp; [`lib.rs`](src-tauri/src/lib.rs) | Strict `default-src 'self'` CSP, minimal capabilities (`core:default`, `updater:default`), parent-PID orphan watchdog, and Minisign-verified OTA updates. |

---

## Development & CI

### Local Setup

```bash
npm install            # Installs frontend deps + sidecar/ deps via postinstall
npm run tauri:dev      # Starts Vite (1420), Tauri shell, and Node sidecar (127.0.0.1:8000-8010)
```

### Verification Suite

```bash
npm run check                                                              # svelte-check (strict TS) + tsc on sidecar/
node sidecar/test-e2e.mjs                                                  # E2E MCP routing, Bearer auth & 401/403/400 tests
cargo fmt --manifest-path src-tauri/Cargo.toml --check                     # Rust formatting check
cargo clippy --manifest-path src-tauri/Cargo.toml --all-targets --all-features -- -D warnings
```

### Building & Releases

```bash
npm run build:sidecar        # Bundles minified CommonJS sidecar (~1.7 MB server.cjs)
npm run build                # Builds Vite production frontend bundle in dist/
npm run tauri:build          # Builds desktop app + platform installers
npm run tauri:build:signed   # Builds with src-tauri/tauri.updater.conf.json (requires TAURI_SIGNING_PRIVATE_KEY)
```

<details>
<summary><strong>CI Release Pipeline (Windows, macOS ARM64/x64 &amp; Ubuntu 22.04 + <code>latest.json</code>)</strong></summary>

1. Add `TAURI_SIGNING_PRIVATE_KEY` and `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` under **GitHub Settings → Secrets and variables → Actions**.
2. Push a version tag matching `package.json` / `tauri.conf.json` (`git tag -a v1.0.3 -m "MCP Switchboard v1.0.3" && git push origin v1.0.3`) or trigger **Actions → Release and Publish OTA Updates → Run workflow**.
3. [`release.yml`](.github/workflows/release.yml) runs `create-release` (draft) → parallel builds (`windows-latest`, `macos-latest` `aarch64` &amp; `x86_64`, `ubuntu-22.04`) with `npm run check` + `node sidecar/test-e2e.mjs` + `tauri-apps/tauri-action@v1` → atomic `publish-release` updating `latest.json`.

</details>

---

## Project Structure

```text
mcp-switchboard/
├── .github/workflows/release.yml       # Atomic multi-OS build, Minisign signing & latest.json CI
├── public/
│   ├── app-icon.png                    # Desktop & header squircle application icon
│   └── icons/                          # Brand & tool SVG icons for AI agents and MCP servers
├── sidecar/                            # Node.js Express + @modelcontextprotocol/sdk multiplexer
│   ├── server.js                       # /mcp, /sse, /health, origin/token-guarded /api/* & SSE
│   ├── sample-mcp-server.mjs           # Sample STDIO MCP server used by E2E suite
│   ├── test-e2e.mjs                    # Security (401/403/400), process & MCP routing E2E tests
│   └── lib/                            # configStore, mcpManager, tunnelManager, processUtils, diagnostics, stdioBridge, appIcon
├── src/                                # Strict TypeScript + Svelte 5 UI
│   ├── App.svelte                      # Root shell, View Transitions theme toggle, SSE sync & OTA banner
│   ├── main.ts / app.css               # Latin variable font loading, tokens & global styles
│   ├── lib/
│   │   ├── api.ts                      # Fast parallel sidecar discovery, auth REST & SSE client
│   │   ├── clientSnippets.ts           # Config generators & OS paths for 27 supported AI clients
│   │   ├── helpGuide.ts                # In-app A–Z Help & FAQ knowledge base
│   │   ├── motion.ts                   # Shared Svelte transitions & sliding indicator helpers
│   │   ├── types.ts                    # Shared domain & API TypeScript interfaces
│   │   ├── updater.ts                  # Two-phase download -> prepare_for_update -> install + relaunch
│   │   ├── icons/                      # AgentIcon, ServerIcon, StreamlineIcon, iconResolver & catalog
│   │   └── primitives/                 # BorderBeam, Button, CountUp, CustomSelect, DotGrid, GlobalTooltip, OrbLoader, SegmentedControl, spotlight, StarBorder, Switch, ThemeToggleButton
│   └── components/                     # OnboardingView, TopConnectionBar, TelemetryStrip, SwitchboardList, ConnectGuideModal, AddMcpModal, SettingsModal, LogViewerModal, ToolInspectorModal
├── src-tauri/                          # Tauri v2 Rust host shell
│   ├── src/lib.rs                      # OS CSPRNG token (`getrandom`), system tray, sidecar lifecycle & OTA commands
│   ├── Cargo.toml                      # Release LTO/strip profile & dependencies
│   ├── tauri.conf.json                 # Strict CSP, bundle resources, updater pubkey & window config
│   ├── tauri.updater.conf.json         # Signed OTA updater build override
│   ├── icons/                          # Cross-platform icons (.ico, .icns, .png, tray-template.png)
│   └── capabilities/default.json       # Least-privilege window capabilities
├── tsconfig.json                       # Strict TypeScript config for Svelte 5 frontend
├── tsconfig.sidecar.json               # TypeScript checkJs config for Node.js sidecar
└── vite.config.js                      # Vite build & local dev proxy config
```
