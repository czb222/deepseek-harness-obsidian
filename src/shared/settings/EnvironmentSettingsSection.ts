import { Notice } from 'obsidian';

import { AccessibleSetting } from '@/shared/settings/AccessibleSetting';

import { getEnvironmentReviewKeysForScope } from '../../core/providers/providerEnvironment';
import type { ProviderHost } from '../../core/providers/ProviderHost';
import type { EnvironmentScope } from '../../core/types/settings';
import { refreshCLIInstallations } from './CLIInstallationSetting';
import { EnvSnippetManager } from './EnvSnippetManager';

interface EnvironmentSettingsSectionOptions {
  container: HTMLElement;
  plugin: ProviderHost;
  scope: EnvironmentScope;
  heading?: string;
  name: string;
  desc: string;
  placeholder: string;
  renderCustomContextLimits?: (container: HTMLElement) => void;
}

export function renderEnvironmentSettingsSection(
  options: EnvironmentSettingsSectionOptions,
): void {
  const {
    container,
    plugin,
    scope,
    heading,
    name,
    desc,
    placeholder,
    renderCustomContextLimits,
  } = options;

  if (heading) {
    new AccessibleSetting(container).setName(heading).setHeading();
  }

  const refreshInstallations = (): void => {
    refreshCLIInstallations(container.closest('.dsh-settings') ?? container);
  };

  let envTextarea: HTMLTextAreaElement | null = null;
  const reviewEl = container.createDiv({
    cls: 'dsh-env-review-warning dsh-setting-validation dsh-setting-validation-warning dsh-hidden',
  });

  const updateReviewWarning = () => {
    const reviewKeys = getEnvironmentReviewKeysForScope(envTextarea?.value ?? '', scope);
    if (reviewKeys.length === 0) {
      reviewEl.toggleClass('dsh-hidden', true);
      reviewEl.empty();
      return;
    }

    reviewEl.setText(`Review environment ownership for: ${reviewKeys.join(', ')}`);
    reviewEl.toggleClass('dsh-hidden', false);
  };

  new AccessibleSetting(container)
    .setName(name)
    .setDesc(desc)
    .setClass('dsh-settings-textarea')
    .addTextArea((text) => {
      text
        .setPlaceholder(placeholder)
        .setValue(plugin.getEnvironmentVariablesForScope(scope));
      text.inputEl.rows = 6;
      text.inputEl.cols = 50;
      text.inputEl.addClass('dsh-settings-env-textarea');
      text.inputEl.setAttribute('aria-label', name);
      text.inputEl.dataset.envScope = scope;
      text.inputEl.addEventListener('input', () => updateReviewWarning());
      text.inputEl.addEventListener('blur', () => {
        void (async (): Promise<void> => {
          try {
            await plugin.applyEnvironmentVariables(scope, text.inputEl.value);
            refreshInstallations();
            renderCustomContextLimits?.(contextLimitsContainer);
            updateReviewWarning();
          } catch {
            new Notice('Could not complete environment update.');
          }
        })();
      });
      envTextarea = text.inputEl;
    });

  updateReviewWarning();

  const contextLimitsContainer = container.createDiv({ cls: 'dsh-context-limits-container' });
  renderCustomContextLimits?.(contextLimitsContainer);

  const envSnippetsContainer = container.createDiv({ cls: 'dsh-env-snippets-container' });
  new EnvSnippetManager(envSnippetsContainer, plugin, scope, () => {
    refreshInstallations();
    renderCustomContextLimits?.(contextLimitsContainer);
  });
}
