import { SettingsCoordinator } from '@/app/settings/SettingsCoordinator';
import type { ProviderHost } from '@/core/providers/ProviderHost';
import type { ProviderId } from '@/core/providers/types';
import type { DshSettings } from '@/core/types';

export interface ProviderHostFixtureOptions {
  /** Overrides application defaults; the fixture owns the resulting mutable document. */
  settings?: Partial<DshSettings>;
  /** Reuse a caller-owned vault; only a vault created by this fixture is removed by dispose. */
  vault?: import('@test/helpers/core/DesktopVault').DesktopVault;
  app?: import('obsidian').App;
  /** A fault/observation hook before the real settings write. */
  beforePersist?: (settings: DshSettings) => void | Promise<void>;
  /** Runs after durable commit with the real coordinator's publication-error semantics. */
  afterPublish?: (settings: Readonly<DshSettings>, previous: Readonly<DshSettings>) => void | Promise<void>;
  /** Replace a host capability for a test-specific external response or fault. */
  overrides?: Partial<ProviderHost>;
}

/**
 * Complete provider host over the real settings, environment, lifecycle and storage owners.
 * Native CLI lookup defaults to unavailable; inject that external result through overrides.
 * The endpoint binds only when used. dispose is idempotent and also runs at test completion.
 */
export async function createProviderHostFixture(options: ProviderHostFixtureOptions = {}) {
  const [
    { DesktopVault }, { DEFAULT_DSH_SETTINGS }, { DshSettingsStorage },
    { DshProviderHost }, { ProviderExecutionLifecycleRegistry }, { LoopbackSessionToolServer },
    { getInstallationKey }, { EnvironmentSettingsService }, { RuntimeSettingsCoordinator },
    { ConversationRepository }, { ConversationPersistenceStore }, { ProviderRegistry }, { ProviderSettingsCoordinator },
  ] = await Promise.all([
    import('@test/helpers/core/DesktopVault'), import('@test/helpers/defaultSettings'),
    import('@/app/settings/DshSettingsStorage'), import('@/composition/DshProviderHost'),
    import('@/core/execution'), import('@/core/session-tools/LoopbackSessionToolServer'),
    import('@/core/device/InstallationKey'), import('@/app/settings/EnvironmentSettingsService'),
    import('@/app/settings/RuntimeSettingsCoordinator'), import('@/app/conversations/ConversationRepository'),
    import('@/app/storage/ConversationPersistenceStore'), import('@/core/providers/ProviderRegistry'),
    import('@/core/providers/ProviderSettingsCoordinator'),
  ]);
  const vault = options.vault ?? await DesktopVault.create();
  const settings = Object.assign(structuredClone(DEFAULT_DSH_SETTINGS), options.settings);
  const settingsStorage = new DshSettingsStorage(vault.files, DEFAULT_DSH_SETTINGS);
  const coordinator = new SettingsCoordinator(settings, async draft => {
    await options.beforePersist?.(draft);
    await settingsStorage.save(draft);
  }, options.afterPublish);
  const lifecycle = new ProviderExecutionLifecycleRegistry();
  const endpoint = new LoopbackSessionToolServer();
  const storage = { installationKey: getInstallationKey(), getAdapter: () => vault.files };
  const notifications: ProviderId[] = [];
  let environmentService: InstanceType<typeof EnvironmentSettingsService> | undefined;
  function environment() {
    if (environmentService) return environmentService;
    const conversations = new ConversationRepository({
      providers: ProviderRegistry, providerSettings: ProviderSettingsCoordinator,
      getSettings: () => settings, getVaultPath: () => vault.root,
      persistence: new ConversationPersistenceStore(vault.files, storage.installationKey),
      onConversationDeleted: async () => undefined,
    });
    const runtimeSettings = new RuntimeSettingsCoordinator({
      settings: coordinator, conversations, executionLifecycle: lifecycle,
      getSettings: () => settings, canCompleteInvalidations: () => true,
    });
    environmentService = new EnvironmentSettingsService({
      getSettings: () => settings, runtimeSettings, executionLifecycle: lifecycle,
      providers: ProviderRegistry, providerSettings: ProviderSettingsCoordinator,
      onEnvironmentApplied: async ids => { notifications.push(...ids); },
    });
    return environmentService;
  }
  const host: ProviderHost = new DshProviderHost({
    app: options.app ?? vault.app, settings: coordinator, executionLifecycleRegistry: lifecycle,
    storage, sessionToolEndpoint: endpoint,
    environment: {
      getActiveEnvironmentVariables: id => environment().getActiveEnvironmentVariables(id),
      getEnvironmentVariablesForScope: scope => environment().getEnvironmentVariablesForScope(scope),
      applyEnvironmentVariables: (scope, value) => environment().applyEnvironmentVariables(scope, value),
      applyEnvironmentVariablesBatch: updates => environment().applyEnvironmentVariablesBatch(updates),
      applyProviderRuntimeSettings: (ids, mutation, applied) => environment().applyProviderRuntimeSettings(ids, mutation, applied),
    },
    notifyProviderChatOptionsChanged: async id => { notifications.push(id); },
  });
  Object.defineProperties(host, Object.getOwnPropertyDescriptors({
    getResolvedProviderCliPath: async () => null,
    ...options.overrides,
  } satisfies Partial<ProviderHost>));
  let disposal: Promise<void> | undefined;
  function dispose(): Promise<void> {
    disposal ??= (async () => {
      try { await lifecycle.dispose(); }
      finally {
        await coordinator.mutateConditionally(() => false);
        try { await endpoint.close(); }
        finally { if (!options.vault) await vault.dispose(); }
      }
    })();
    return disposal;
  }
  onTestFinished(dispose);
  return { host, settings, coordinator, lifecycle, vault, settingsStorage, storage, notifications, dispose };
}
