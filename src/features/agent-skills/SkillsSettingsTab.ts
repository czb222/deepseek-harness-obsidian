import { type App, Notice } from 'obsidian';

import { normalizeHiddenCommandList } from '@/core/providers/commands/hiddenCommands';
import type { VaultFileAdapter } from '@/core/storage/VaultFileAdapter';
import type { DshSettings } from '@/core/types/settings';
import { AgentSkillManagementCoordinator } from '@/features/agent-skills/AgentSkillManagementCoordinator';
import { AgentSkillRepository } from '@/features/agent-skills/AgentSkillRepository';
import { AgentSkillSettings, type AgentSkillSettingsOptions } from '@/features/agent-skills/AgentSkillSettings';
import type { FeatureHost } from '@/features/FeatureHost';
import { t } from '@/i18n/i18n';
import { AccessibleSetting } from '@/shared/settings/AccessibleSetting';
import { DebouncedSettingsWriter } from '@/shared/settings/DebouncedSettingsWriter';

export type SkillsSettingsHost = Pick<FeatureHost, 'settings' | 'mutateSettings' | 'notifyAgentSkillsChanged'>;


/** Filesystem management for the shared vault skill folder. */
export class SkillsSettingsTab {
  private readonly textEdits: DebouncedSettingsWriter<DshSettings>;
  private renderGeneration = 0;
  private readonly panels: AgentSkillSettings[] = [];
  private readonly bodyEl: HTMLElement;

  constructor(
    containerEl: HTMLElement,
    private readonly app: App,
    private readonly files: VaultFileAdapter,
    private readonly host: SkillsSettingsHost,
  ) {
    this.textEdits = new DebouncedSettingsWriter(mutation => host.mutateSettings(mutation),
      () => { new Notice('Failed to save settings'); });
    this.bodyEl = containerEl.createDiv({ cls: 'dsh-skills-tab' });
    this.#renderHiddenCommands(containerEl);
    void this.render();
  }

  flush(): void {
    void this.textEdits.flush();
  }

  dispose(): void {
    void this.textEdits.flush();
    this.renderGeneration += 1;
    this.#disposePanels();
  }

  async render(): Promise<void> {
    ++this.renderGeneration;

    this.#disposePanels();
    this.bodyEl.empty();
    this.#renderPanel(
      this.bodyEl,
      new AgentSkillRepository(this.files, { frontmatterPolicy: 'portable' }),
      null,
      {
        title: t('settings.tabs.skills'),
        help: t('settings.skills.sharedHelp'),
      },
    );
  }

  #renderPanel(
    container: HTMLElement,
    repository: AgentSkillRepository,
    commands: null,
    options: AgentSkillSettingsOptions,
  ): void {
    const coordinator = new AgentSkillManagementCoordinator(
      repository,
      () => this.host.notifyAgentSkillsChanged(),
      commands,
    );
    // Refresh re-reads the link state too, which can change outside Obsidian.
    this.panels.push(new AgentSkillSettings(container, coordinator, this.app, {
      ...options,
      onRefresh: () => void this.render(),
    }));
  }

  #renderHiddenCommands(containerEl: HTMLElement): void {
    new AccessibleSetting(containerEl)
      .setName(t('settings.skills.hidden.name'))
      .setDesc(t('settings.skills.hidden.desc'))
      .setClass('dsh-settings-textarea')
      .setClass('dsh-skills-hidden-setting')
      .addTextArea((text) => {
        text
          .setPlaceholder(t('settings.skills.hidden.placeholder'))
          .setValue(this.host.settings.hiddenCommands.join('\n'))
          .onChange((value) => {
            this.textEdits.schedule('hiddenCommands', (settings) => {
              settings.hiddenCommands = normalizeHiddenCommandList(value.split(/\r?\n/));
            });
          });
        text.inputEl.addEventListener('blur', () => { void this.textEdits.flush(); });
        text.inputEl.rows = 4;
        text.inputEl.cols = 30;
        text.inputEl.setAttribute('aria-label', t('settings.skills.hidden.name'));
      });
  }

  #disposePanels(): void {
    for (const panel of this.panels) panel.dispose();
    this.panels.length = 0;
  }
}
