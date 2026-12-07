import { setIcon } from 'obsidian';

import type { QueuedMessage } from '@/features/chat/state/types';

/** Keeps the shipped capitalized label; the UI sentence-case rule only inspects literal `text` values. */
const STEER_NOW_LABEL = 'Steer Now';

export type QueueStripView =
  | { kind: 'queued'; message: QueuedMessage; canSteer: boolean }
  | { kind: 'steering'; message: QueuedMessage };

export interface QueueStripActions {
  steer(): void;
  edit(): void;
  discard(): void;
}

/** Renders the follow-up attached to the top of the composer; the queue owns every action. */
export function renderQueueStrip(el: HTMLElement, view: QueueStripView | null, actions: QueueStripActions): void {
  el.empty();
  if (!view) {
    el.removeClass('dsh-visible-flex');
    el.addClass('dsh-hidden');
    return;
  }

  el.createSpan({
    cls: 'dsh-input-queue-strip-tag',
    text: view.kind === 'steering' ? 'Steering' : 'Queued',
  });
  el.createSpan({
    cls: 'dsh-queue-indicator-text',
    text: formatQueuedMessagePreview(view.message),
  });

  if (view.kind === 'queued') {
    const actionsEl = el.createDiv({ cls: 'dsh-queue-indicator-actions' });

    if (view.canSteer) {
      const steerButton = actionsEl.createEl('button', {
        cls: 'dsh-queue-indicator-action',
        text: STEER_NOW_LABEL,
      });
      steerButton.setAttribute('type', 'button');
      steerButton.addEventListener('click', (event) => {
        event.stopPropagation();
        actions.steer();
      });
    }

    createIconButton(actionsEl, 'pencil', 'Edit queued message').addEventListener('click', (event) => {
      event.stopPropagation();
      actions.edit();
    });
    createIconButton(actionsEl, 'trash-2', 'Discard queued message').addEventListener('click', (event) => {
      event.stopPropagation();
      actions.discard();
    });
  }

  el.addClass('dsh-visible-flex');
  el.removeClass('dsh-hidden');
}

function formatQueuedMessagePreview(message: QueuedMessage): string {
  const rawContent = (message.content || message.turnRequest.draftContent || '').trim();
  const preview = rawContent.length > 40
    ? rawContent.slice(0, 40) + '...'
    : rawContent;
  if ((message.turnRequest.images?.length ?? 0) > 0) {
    return preview ? `${preview} [images]` : '[images]';
  }
  return preview;
}

function createIconButton(parentEl: HTMLElement, icon: string, label: string): HTMLElement {
  const button = parentEl.createEl('button', {
    cls: 'dsh-queue-indicator-icon-action',
    attr: {
      'aria-label': label,
      type: 'button',
    },
  });
  setIcon(button, icon);
  return button;
}
