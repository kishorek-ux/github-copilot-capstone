import { loadLocalCatalog } from '../domain/catalog';
import type { Catalog } from '../domain/catalog';
import { createCheckoutCommandHandler } from '../domain/checkout';
import { createReorderCommandHandler } from '../domain/orders';
import { createCityConfirmCommandHandler } from '../features/profile/cityConfirmCommand';
import { createAppStateOwner } from '../state/appStateOwner';
import type { DemoProfile, SampleCity } from '../state/sessionStore';

export function createTestAppStateOwner(
  city: SampleCity = 'Chennai',
  displayName = 'Demo Visitor',
  catalogInput?: Catalog,
) {
  const result = catalogInput ? null : loadLocalCatalog();
  const catalog =
    catalogInput ??
    (result && result.success
      ? result.value
      : (() => {
          if (result && !result.success) {
            throw new Error(`${result.error.path}: ${result.error.message}`);
          }
          throw new Error('Sample catalog is unavailable.');
        })());
  const owner = createAppStateOwner({
    catalog,
    commandHandlers: {
      cityConfirm: createCityConfirmCommandHandler(),
      checkout: createCheckoutCommandHandler(),
      reorder: createReorderCommandHandler(),
    },
  });
  const profile: DemoProfile = { displayName, selectedCity: city };
  if (!owner.getState().profile) {
    const saved = owner.setProfile(profile);
    if (!saved.accepted) {
      throw new Error(saved.message ?? 'Could not seed the test profile.');
    }
  }
  return owner;
}
