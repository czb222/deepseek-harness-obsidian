import type { SessionToolSendStatus } from '@/core/session-tools/sessionToolSpecs';
import type { ClientSendOptions, SessionMessagingService } from '@/features/chat/session-messaging/SessionMessagingService';

/** Workspace event fired with `DshTurnEndedEvent` when a session finishes its turn and any work it left running. */
export const DSH_TURN_ENDED_EVENT = 'dsh:turn-ended';

export interface DshTurnEndedEvent {
  readonly sessionId: string;
}

/**
 * Experimental API for other plugins, reached as `app.plugins.getPlugin('deepseekharness').api`.
 * Its shape may change in minor releases while `version` is 1.
 */
export interface DshAPI {
  readonly version: 1;
  /** The session shown in the focused chat view. */
  getActiveSessionId(): string | null;
  /** Delivers text as the user's own prompt; `interrupt` without text only stops the session. */
  send(sessionId: string, options: ClientSendOptions): Promise<SessionToolSendStatus>;
  /** The last finished turn's final reply as Markdown; empty when none has finished. */
  read(sessionId: string): Promise<string>;
}

export function createDshAPI(messaging: SessionMessagingService): DshAPI {
  return Object.freeze({
    version: 1 as const,
    getActiveSessionId: () => messaging.getActiveSessionId(),
    send: (sessionId: string, options: ClientSendOptions) => messaging.sendAsUser(sessionId, options),
    read: (sessionId: string) => messaging.readLastReply(sessionId),
  });
}
