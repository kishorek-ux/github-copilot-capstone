import type {
  AppStateCommandHandler,
  CityConfirmIntent,
} from '../../state/appStateOwner';
import { cityChangeConsentToken } from '../../state/appStateOwner';

export function createCityConfirmCommandHandler(): AppStateCommandHandler<CityConfirmIntent> {
  return (latestState, intent) => {
    const reject = (message: string) => ({
      kind: 'no-change' as const,
      message,
    });

    if (!latestState.profile || !latestState.activeCity) {
      return reject('Choose a sample city before editing your profile.');
    }
    if (!latestState.catalog) {
      return reject(
        latestState.catalogError?.message ??
          'The sample catalog is unavailable. Your profile was not changed.',
      );
    }
    if (
      !latestState.catalog.locations.some(
        (location) => location.city === intent.profile.selectedCity,
      )
    ) {
      return reject('That sample city is not available in the current catalog.');
    }
    if (cityChangeConsentToken(latestState) !== intent.consentToken) {
      return reject('Your cart or active city changed. Review the current cart and confirm again.');
    }
    if (intent.profile.selectedCity === latestState.activeCity) {
      return reject('Your profile already uses this sample city.');
    }
    if (latestState.cart.length > 0 && !intent.confirmed) {
      return reject('Confirm the current cart before changing your sample city.');
    }

    return {
      kind: 'publish' as const,
      nextState: {
        ...latestState,
        profile: intent.profile,
        activeCity: intent.profile.selectedCity,
        cart: [],
        checkoutAddressDraft: null,
      },
    };
  };
}
