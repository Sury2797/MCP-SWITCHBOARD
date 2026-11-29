<script lang="ts">
  import { tick, onDestroy } from 'svelte';
  import { fade } from 'svelte/transition';
  import StreamlineIcon from '../lib/icons/StreamlineIcon.svelte';
  import Button from '../lib/primitives/Button.svelte';
  import { BACKDROP_FADE, glassModal } from '../lib/motion';
  import { detectPlatform, getInstallCommand } from '../lib/platform';

  interface Props {
    open?: boolean;
    port?: number;
    onClose?: () => void;
  }

  let {
    open = false,
    port = 8000,
    onClose = () => {},
  }: Props = $props();

  let dialogEl = $state<HTMLDivElement | null>(null);
  let copiedKey = $state<string | null>(null);
  let copiedTimer: ReturnType<typeof setTimeout> | undefined;

  const platform = detectPlatform();
  const cloudflaredInstallCmd = getInstallCommand('cloudflared', platform);
  const activePort = $derived(port || 8000);
  const localServiceUrl = $derived(`127.0.0.1:${activePort}`);
  const localMcpUrl = $derived(`http://127.0.0.1:${activePort}/mcp`);

  onDestroy(() => {
    clearTimeout(copiedTimer);
  });

  $effect(() => {
    if (open) {
      copiedKey = null;
      void tick().then(() => dialogEl?.focus());
    }
  });

  async function copyText(key: string, text: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(text);
      copiedKey = key;
      clearTimeout(copiedTimer);
      copiedTimer = setTimeout(() => {
        copiedKey = null;
      }, 1600);
    } catch {
      // Clipboard unavailable
    }
  }
</script>

{#if open}
  <div
    transition:fade={BACKDROP_FADE}
    class="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
  >
    <button
      type="button"
      aria-label="Close setup guide overlay"
      onclick={onClose}
      class="fixed inset-0 cursor-default bg-transparent"
      tabindex="-1"
    ></button>

    <div
      bind:this={dialogEl}
      transition:glassModal
      role="dialog"
      aria-modal="true"
      aria-labelledby="tunnel-guide-title"
      tabindex="-1"
      class="board-glass-modal relative z-10 w-[94vw] max-w-2xl max-h-[min(88vh,780px)] rounded-2xl border border-graphite-200/80 dark:border-white/[0.09] flex flex-col overflow-hidden focus:outline-none"
    >
      <!-- Header -->
      <div class="flex items-center justify-between gap-3 border-b border-graphite-200/80 dark:border-white/[0.08] px-5 py-3.5 shrink-0">
        <div class="flex items-center gap-3 min-w-0">
          <div class="flex h-8 w-8 items-center justify-center rounded-xl border border-graphite-200 dark:border-white/[0.1] bg-graphite-50/90 dark:bg-white/[0.05] text-graphite-700 dark:text-graphite-200 shrink-0 shadow-xs">
            <StreamlineIcon name="HelpCircle" size={15} />
          </div>
          <div class="min-w-0">
            <h2 id="tunnel-guide-title" class="text-sm font-semibold text-graphite-950 dark:text-graphite-50 truncate">
              Tunnel &amp; One-Time Setup Guide
            </h2>
            <p class="text-[11px] text-graphite-500 dark:text-graphite-400 truncate">
              Local IDEs, CLI agents &amp; Web connectors — all doubts answered
            </p>
          </div>
        </div>
        <Button variant="ghost" size="xs" iconOnly onclick={onClose} aria-label="Close setup guide">
          <StreamlineIcon name="X" size={13} />
        </Button>
      </div>

      <!-- Body -->
      <div class="flex-1 min-h-0 p-5 space-y-4 overflow-y-auto overscroll-contain text-xs text-graphite-700 dark:text-graphite-300">
        <!-- Quick Decision Matrix: Local vs Quick Tunnel vs Permanent Tunnel -->
        <section class="rounded-xl border border-graphite-200/80 dark:border-white/[0.08] bg-graphite-50/80 dark:bg-white/[0.03] p-4 space-y-2.5">
          <p class="text-xs font-semibold text-graphite-950 dark:text-graphite-50">
            Which mode do I need?
          </p>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
            <div class="rounded-lg border border-graphite-200/80 dark:border-white/[0.08] bg-white/70 dark:bg-graphite-950/60 p-2.5 space-y-1">
              <p class="font-semibold text-graphite-900 dark:text-graphite-100">1. Local Apps (This PC)</p>
              <p class="text-graphite-600 dark:text-graphite-400 leading-relaxed">
                Cursor, VS Code, Antigravity IDE, Windsurf, Claude Code, Codex, Gemini CLI, Zed, JetBrains.
              </p>
              <p class="font-mono text-[10px] text-graphite-800 dark:text-graphite-200 pt-0.5">
                Already permanent: {localMcpUrl} (no tunnel needed)
              </p>
            </div>
            <div class="rounded-lg border border-graphite-200/80 dark:border-white/[0.08] bg-white/70 dark:bg-graphite-950/60 p-2.5 space-y-1">
              <p class="font-semibold text-graphite-900 dark:text-graphite-100">2. Quick Tunnel (No Domain)</p>
              <p class="text-graphite-600 dark:text-graphite-400 leading-relaxed">
                For Gemini Web, ChatGPT Web, or Claude Web when you don't own a domain.
              </p>
              <p class="font-mono text-[10px] text-graphite-800 dark:text-graphite-200 pt-0.5">
                Instant *.trycloudflare.com/mcp (rotates on restart)
              </p>
            </div>
            <div class="rounded-lg border border-graphite-200/80 dark:border-white/[0.08] bg-white/70 dark:bg-graphite-950/60 p-2.5 space-y-1">
              <p class="font-semibold text-graphite-900 dark:text-graphite-100">3. Permanent Named Tunnel</p>
              <p class="text-graphite-600 dark:text-graphite-400 leading-relaxed">
                Fixed <code class="font-mono">https://</code> URL that never changes for Web &amp; remote clients.
              </p>
              <p class="font-mono text-[10px] text-graphite-800 dark:text-graphite-200 pt-0.5">
                Requires a real domain you own on Cloudflare
              </p>
            </div>
          </div>
        </section>

        <!-- Step 1: Prerequisites -->
        <section class="rounded-xl border border-graphite-200/80 dark:border-white/[0.08] bg-white/60 dark:bg-graphite-950/50 p-4 space-y-2.5">
          <div class="flex items-center gap-2">
            <span class="inline-flex h-5 w-5 items-center justify-center rounded-full bg-graphite-900 text-[10px] font-bold text-white dark:bg-white dark:text-graphite-950 shrink-0">1</span>
            <h3 class="text-xs font-semibold text-graphite-950 dark:text-graphite-50">
              Prerequisites (One-Time)
            </h3>
          </div>
          <ul class="space-y-1.5 text-[11px] text-graphite-600 dark:text-graphite-400 pl-7 list-disc">
            <li><strong class="text-graphite-800 dark:text-graphite-200">Node.js 20+</strong> (for <code class="font-mono">npx</code> servers; <code class="font-mono">uv</code> is optional for Python servers).</li>
            <li><strong class="text-graphite-800 dark:text-graphite-200">For Permanent Named Tunnel only:</strong> a real domain managed on <strong class="text-graphite-800 dark:text-graphite-200">Cloudflare</strong> (free Cloudflare account works).</li>
            <li><strong class="text-graphite-800 dark:text-graphite-200">cloudflared</strong> installed (only needed when turning HTTPS Tunnel ON):</li>
          </ul>
          <div class="ml-7 flex items-center justify-between gap-2 rounded-lg border border-graphite-200 dark:border-graphite-800 bg-graphite-50 dark:bg-graphite-950 px-3 py-2">
            <code class="font-mono text-[11px] text-graphite-800 dark:text-graphite-200 truncate select-all">
              {cloudflaredInstallCmd}
            </code>
            <Button
              type="button"
              variant="ghost"
              size="xs"
              iconOnly
              onclick={() => copyText('install', cloudflaredInstallCmd)}
              aria-label="Copy cloudflared install command"
              title="Copy command"
            >
              <StreamlineIcon name={copiedKey === 'install' ? 'Check' : 'Copy'} size={12} />
            </Button>
          </div>
        </section>

        <!-- Step 2: Cloudflare Tunnel -->
        <section class="rounded-xl border border-graphite-200/80 dark:border-white/[0.08] bg-white/60 dark:bg-graphite-950/50 p-4 space-y-2.5">
          <div class="flex items-center gap-2">
            <span class="inline-flex h-5 w-5 items-center justify-center rounded-full bg-graphite-900 text-[10px] font-bold text-white dark:bg-white dark:text-graphite-950 shrink-0">2</span>
            <h3 class="text-xs font-semibold text-graphite-950 dark:text-graphite-50">
              Create Permanent Named Tunnel in Cloudflare
            </h3>
          </div>
          <ol class="space-y-1.5 text-[11px] text-graphite-600 dark:text-graphite-400 pl-7 list-decimal leading-relaxed">
            <li>Open <code class="font-mono text-graphite-800 dark:text-graphite-200">one.dash.cloudflare.com</code> → <strong class="text-graphite-800 dark:text-graphite-200">Networks → Tunnels → Create a tunnel → Cloudflared</strong>.</li>
            <li>Name it (e.g. <code class="font-mono">mcp-switchboard</code>) and save. Copy the <strong class="text-graphite-800 dark:text-graphite-200">Tunnel Token</strong> (<code class="font-mono">eyJhIjoi...</code> after <code class="font-mono">--token</code>).</li>
            <li>
              In <strong class="text-graphite-800 dark:text-graphite-200">Public Hostname</strong>, pick your real domain from the dropdown and route it to Switchboard:
              <div class="mt-1.5 grid grid-cols-2 sm:grid-cols-4 gap-1.5 font-mono text-[10px]">
                <div class="rounded-md border border-graphite-200 dark:border-graphite-800 bg-graphite-50 dark:bg-graphite-950 px-2 py-1.5">
                  <span class="block text-graphite-400">Subdomain</span>
                  <span class="text-graphite-800 dark:text-graphite-200">mcp</span>
                </div>
                <div class="rounded-md border border-graphite-200 dark:border-graphite-800 bg-graphite-50 dark:bg-graphite-950 px-2 py-1.5">
                  <span class="block text-graphite-400">Domain</span>
                  <span class="text-graphite-800 dark:text-graphite-200">your-real-domain</span>
                </div>
                <div class="rounded-md border border-graphite-200 dark:border-graphite-800 bg-graphite-50 dark:bg-graphite-950 px-2 py-1.5">
                  <span class="block text-graphite-400">Type</span>
                  <span class="text-graphite-800 dark:text-graphite-200">HTTP</span>
                </div>
                <div class="rounded-md border border-graphite-200 dark:border-graphite-800 bg-graphite-50 dark:bg-graphite-950 px-2 py-1.5">
                  <span class="block text-graphite-400">URL</span>
                  <span class="text-graphite-800 dark:text-graphite-200">{localServiceUrl}</span>
                </div>
              </div>
            </li>
          </ol>
          <p class="ml-7 text-[10px] text-graphite-500 dark:text-graphite-400">
            Prefer CLI instead of a token? Run <code class="font-mono">cloudflared tunnel login</code>, <code class="font-mono">cloudflared tunnel create my-mcp-tunnel</code>, and <code class="font-mono">cloudflared tunnel route dns my-mcp-tunnel mcp.yourdomain.com</code>, then enter the tunnel name in Settings (leaving Token blank).
          </p>
        </section>

        <!-- Step 3: Fill Switchboard Settings -->
        <section class="rounded-xl border border-graphite-200/80 dark:border-white/[0.08] bg-white/60 dark:bg-graphite-950/50 p-4 space-y-2.5">
          <div class="flex items-center gap-2">
            <span class="inline-flex h-5 w-5 items-center justify-center rounded-full bg-graphite-900 text-[10px] font-bold text-white dark:bg-white dark:text-graphite-950 shrink-0">3</span>
            <h3 class="text-xs font-semibold text-graphite-950 dark:text-graphite-50">
              Save Settings in MCP Switchboard
            </h3>
          </div>
          <ul class="space-y-1.5 text-[11px] text-graphite-600 dark:text-graphite-400 pl-7 list-disc leading-relaxed">
            <li><strong class="text-graphite-800 dark:text-graphite-200">Permanent Domain:</strong> <code class="font-mono">https://mcp.yourdomain.com/mcp</code> (must match the Public Hostname you added in Cloudflare).</li>
            <li><strong class="text-graphite-800 dark:text-graphite-200">Cloudflare Tunnel Token:</strong> paste your <code class="font-mono">eyJhIjoi...</code> token and leave <strong class="text-graphite-800 dark:text-graphite-200">Or Local Named Tunnel Name</strong> blank.</li>
            <li><strong class="text-graphite-800 dark:text-graphite-200">Optional Endpoint Bearer Token:</strong> click <strong class="text-graphite-800 dark:text-graphite-200">Generate</strong> so public tunnel requests require <code class="font-mono">Authorization: Bearer &lt;token&gt;</code>.</li>
            <li>Turn <strong class="text-graphite-800 dark:text-graphite-200">Auto-start Cloudflare Tunnel on launch</strong> and <strong class="text-graphite-800 dark:text-graphite-200">Close to system tray</strong> <strong class="text-graphite-800 dark:text-graphite-200">ON</strong>, click <strong class="text-graphite-800 dark:text-graphite-200">Save Settings</strong>, then flip the top-bar <strong class="text-graphite-800 dark:text-graphite-200">HTTPS Tunnel</strong> switch <strong class="text-graphite-800 dark:text-graphite-200">ON</strong>.</li>
          </ul>
        </section>

        <!-- Step 4: Connect All Clients Once -->
        <section class="rounded-xl border border-graphite-200/80 dark:border-white/[0.08] bg-white/60 dark:bg-graphite-950/50 p-4 space-y-2.5">
          <div class="flex items-center gap-2">
            <span class="inline-flex h-5 w-5 items-center justify-center rounded-full bg-graphite-900 text-[10px] font-bold text-white dark:bg-white dark:text-graphite-950 shrink-0">4</span>
            <h3 class="text-xs font-semibold text-graphite-950 dark:text-graphite-50">
              Connect Every IDE, CLI &amp; Web Agent Once
            </h3>
          </div>
          <ul class="space-y-1.5 text-[11px] text-graphite-600 dark:text-graphite-400 pl-7 list-disc leading-relaxed">
            <li>
              <strong class="text-graphite-800 dark:text-graphite-200">Local IDEs &amp; CLIs (same PC):</strong> Open <strong class="text-graphite-800 dark:text-graphite-200">MCPS Connection</strong> (<code class="font-mono">?</code> in top bar) and copy the snippet once (<code class="font-mono">{localMcpUrl}</code> — fastest, works offline, already permanent).
            </li>
            <li>
              <strong class="text-graphite-800 dark:text-graphite-200">Web &amp; Remote Connectors:</strong> Paste your live <code class="font-mono">https://.../mcp</code> URL into Gemini Web, ChatGPT Web, or Claude Connectors. If you set a Bearer Token, expand <strong class="text-graphite-800 dark:text-graphite-200">Additional settings</strong> in the web connector and enter it there.
            </li>
            <li>
              Click <strong class="text-graphite-800 dark:text-graphite-200">Test Live</strong> inside <strong class="text-graphite-800 dark:text-graphite-200">MCPS Connection</strong> to verify <code class="font-mono">tools/list</code> responds cleanly.
            </li>
          </ul>
        </section>

        <!-- Common Questions & Mistakes (FAQ) -->
        <section class="rounded-xl border border-graphite-200/80 dark:border-white/[0.08] bg-graphite-50/80 dark:bg-white/[0.03] p-4 space-y-2.5">
          <h3 class="text-xs font-semibold text-graphite-950 dark:text-graphite-50">
            Common Questions &amp; Troubleshooting
          </h3>
          <div class="space-y-2 text-[11px] text-graphite-600 dark:text-graphite-400 leading-relaxed">
            <div>
              <p class="font-semibold text-graphite-800 dark:text-graphite-200">
                Can I type any made-up `.com` name into Permanent Domain?
              </p>
              <p>
                No. Typing a domain into Switchboard does not register it in DNS. It must be a real domain you own whose DNS is on Cloudflare with a Public Hostname route to <code class="font-mono">{localServiceUrl}</code>.
              </p>
            </div>
            <div>
              <p class="font-semibold text-graphite-800 dark:text-graphite-200">
                Can I put a `*.trycloudflare.com` URL into Permanent Domain?
              </p>
              <p>
                No. <code class="font-mono">trycloudflare.com</code> URLs are temporary per-session Quick Tunnels that rotate on restart. If you don't own a domain, stay on <strong class="text-graphite-800 dark:text-graphite-200">Quick Tunnel</strong> and keep <strong class="text-graphite-800 dark:text-graphite-200">Close to system tray</strong> ON so the URL stays live as long as the app runs.
              </p>
            </div>
            <div>
              <p class="font-semibold text-graphite-800 dark:text-graphite-200">
                Can I put `http://localhost:{activePort}/mcp` into Permanent Domain or Gemini Web?
              </p>
              <p>
                No. <code class="font-mono">http://localhost:{activePort}/mcp</code> is already permanent for every IDE and CLI on this PC, so you don't need to enter it here. Cloud web apps (Gemini Web, ChatGPT Web, Claude Web) cannot reach <code class="font-mono">localhost</code> and require an <code class="font-mono">https://</code> tunnel URL.
              </p>
            </div>
            <div>
              <p class="font-semibold text-graphite-800 dark:text-graphite-200">
                Why does Gemini Web / ChatGPT Web say "server could not be reached"?
              </p>
              <p>
                Check three things: (1) top-bar <strong class="text-graphite-800 dark:text-graphite-200">HTTPS Tunnel</strong> is green (<strong class="text-graphite-800 dark:text-graphite-200">Tunnel live</strong>), (2) the URL resolves in DNS (use Quick Tunnel if you don't own a Cloudflare domain), and (3) if <strong class="text-graphite-800 dark:text-graphite-200">Optional Endpoint Bearer Token</strong> is set, enter that token under <strong class="text-graphite-800 dark:text-graphite-200">Additional settings</strong> in the web connector.
              </p>
            </div>
          </div>
        </section>
      </div>

      <!-- Footer -->
      <div class="flex items-center justify-end gap-2 border-t border-graphite-200/80 dark:border-white/[0.08] px-5 py-3 shrink-0">
        <Button type="button" variant="primary" size="sm" onclick={onClose}>
          Close
        </Button>
      </div>
    </div>
  </div>
{/if}
