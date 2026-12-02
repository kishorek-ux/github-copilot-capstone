import { useEffect, useState } from 'react';
import { AppShell } from './app/AppShell';
import { createCheckoutCommandHandler } from './domain/checkout';
import { createReorderCommandHandler } from './domain/orders';
import { OnboardingFlow } from './features/onboarding/OnboardingFlow';
import { createCityConfirmCommandHandler } from './features/profile/cityConfirmCommand';
import { createAppStateOwner } from './state/appStateOwner';

export default function App() {
  const [owner] = useState(() =>
    createAppStateOwner({
      commandHandlers: {
        cityConfirm: createCityConfirmCommandHandler(),
        checkout: createCheckoutCommandHandler(),
        reorder: createReorderCommandHandler(),
      },
    }),
  );

  useEffect(() => {
    document.title = 'MealMap | Demo food-delivery simulation';
  }, []);

  return (
    <AppShell>
      <OnboardingFlow owner={owner} />
    </AppShell>
  );
}
