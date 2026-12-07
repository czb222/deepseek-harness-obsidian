# Plugin API (experimental)

Other Obsidian plugins can send prompts to DeepSeek Harness sessions, stop their work, and read their final replies.

The API is experimental. Its shape may change in minor releases while `version` is `1`.

## Getting the API

The public Obsidian SDK types omit the runtime plugin manager. Use a local type intersection for the member needed here.

```ts
import type { App } from 'obsidian';

interface DshAPI {
  readonly version: 1;
  getActiveSessionId(): string | null;
  send(
    sessionId: string,
    options: { text?: string; mode?: 'queue' | 'steer' | 'interrupt' },
  ): Promise<SendStatus>;
  read(sessionId: string): Promise<string>;
}

type SendStatus =
  | 'started'
  | 'queued'
  | 'steered'
  | 'uncertain'
  | 'interrupted'
  | 'idle';

const app = this.app as App & {
  plugins: { getPlugin(id: string): { api?: DshAPI } | null };
};
const plugin = app.plugins.getPlugin('deepseekharness');
const api = plugin?.api;
if (api?.version !== 1) return;
```

Resolve the API when needed instead of caching it across plugin reloads. Disabling or updating DeepSeek Harness replaces the plugin instance.

## `send`

The text arrives as an ordinary user prompt. The session uses its own model and reasoning settings and does not need to be open in a tab.

| `mode` | Behavior | Status |
|---|---|---|
| `queue` (default) | Starts a turn or waits for current work. | `started`, `queued` |
| `steer` | Joins a running turn; otherwise queues. | `steered`, `uncertain`, or queue status |
| `interrupt` | Stops current work before delivering the text. | `interrupted`, or queue status |

- `{ mode: 'interrupt' }` without text only stops the session.
- `uncertain` means a steer may or may not have reached DeepSeek Harness. Do not resend it.
- `send` resolves when the input is accepted, not when the reply finishes.

## `read`

Returns the final answer of the last finished turn as Markdown. It excludes progress commentary, tool calls, and thinking. A running turn is not included.

## Turn-ended event

DeepSeek Harness fires `dsh:turn-ended` after a session finishes a turn and any work it left running:

```ts
import type { EventRef, Workspace } from 'obsidian';

const workspace = this.app.workspace as Workspace & {
  on(
    name: 'dsh:turn-ended',
    callback: (event: { sessionId: string }) => void,
  ): EventRef;
};

this.registerEvent(
  workspace.on('dsh:turn-ended', async ({ sessionId }) => {
    if (sessionId !== mySessionId) return;
    const reply = await api.read(sessionId);
    // speak or display the reply
  }),
);
```

Filter by `sessionId` when listening for more than one session.
