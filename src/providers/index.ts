import { registerProviderModules } from '../core/providers/registerProviderModules';
import { deepseekProviderRegistration } from './deepseek/registration';

let builtInProvidersRegistered = false;

export const BUILT_IN_PROVIDER_MODULES = [
  deepseekProviderRegistration,
] as const;

export function registerBuiltInProviders(): void {
  if (builtInProvidersRegistered) {
    return;
  }

  registerProviderModules(BUILT_IN_PROVIDER_MODULES);
  builtInProvidersRegistered = true;
}

registerBuiltInProviders();
