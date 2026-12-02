import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { StatusPanel } from '../../components/StatusPanel';
import heroImage from '../../resources/Vibrant Indian Street Food Spread.png';
import { SAMPLE_CITIES, sessionStore } from '../../state/sessionStore';
import type {
  DemoProfile,
  RecoveryNotice,
  SampleCity,
} from '../../state/sessionStore';
import type { AppStateOwner } from '../../state/appStateOwner';
import { DiscoveryScreen } from '../discovery/DiscoveryScreen';

type OnboardingFlowProps = {
  owner: AppStateOwner;
};

type OnboardingStage = 'welcome' | 'name' | 'location' | 'complete';

function isSampleCity(value: string): value is SampleCity {
  return SAMPLE_CITIES.some((city) => city === value);
}

function getPersistenceMessage(notice: RecoveryNotice | null): string | null {
  switch (notice) {
    case 'storage-unavailable':
      return 'Session storage is unavailable. Your demo profile will stay only while this page remains open.';
    case 'malformed':
    case 'incompatible-version':
      return 'A saved demo profile could not be read, so this demo starts fresh.';
    case 'missing':
    case 'invalid-write':
    case null:
      return null;
  }
}

function getInitialState(owner: AppStateOwner) {
  const result = sessionStore.read('profile');
  const profile = owner.getState().profile;

  return {
    profile,
    stage: profile ? ('complete' as const) : ('welcome' as const),
    displayName: profile?.displayName ?? '',
    selectedCity: profile?.selectedCity ?? ('' as const),
    persistenceMessage: getPersistenceMessage(result.notice),
  };
}

export function OnboardingFlow({ owner }: OnboardingFlowProps) {
  const [initialState] = useState(() => getInitialState(owner));
  const [stage, setStage] = useState<OnboardingStage>(initialState.stage);
  const [, setOwnerRevision] = useState(0);
  const [displayName, setDisplayName] = useState(initialState.displayName);
  const [selectedCity, setSelectedCity] = useState<SampleCity | ''>(
    initialState.selectedCity,
  );
  const [formError, setFormError] = useState<string | null>(null);
  const [persistenceMessage, setPersistenceMessage] = useState<string | null>(
    initialState.persistenceMessage,
  );
  const headingRef = useRef<HTMLHeadingElement>(null);
  const previousStage = useRef(stage);
  const canonicalState = owner.getState();
  const profile = canonicalState.profile;
  const catalog = canonicalState.catalog;

  useEffect(() => {
    if (previousStage.current !== stage) {
      previousStage.current = stage;
      headingRef.current?.focus();
    }
  }, [stage]);

  useEffect(
    () => owner.subscribe(() => setOwnerRevision((revision) => revision + 1)),
    [owner],
  );

  if (!catalog) {
    return (
      <StatusPanel
        kind="error"
        title="Sample locations are unavailable"
        message={`The local sample catalog could not be validated at ${canonicalState.catalogError?.path ?? 'unknown path'}.`}
      />
    );
  }

  function handleNameSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedName = displayName.trim();
    if (!trimmedName) {
      setFormError('Enter a fictional demo name to continue.');
      return;
    }

    setDisplayName(trimmedName);
    setFormError(null);
    setStage('location');
  }

  function handleLocationSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!displayName.trim() || !isSampleCity(selectedCity)) {
      setFormError('Choose one of the sample locations to continue.');
      return;
    }

    const nextProfile: DemoProfile = {
      displayName: displayName.trim(),
      selectedCity,
    };
    const result = owner.setProfile(nextProfile);
    if (!result.accepted) {
      setFormError(result.message ?? 'Your demo profile could not be saved. Please try again.');
      return;
    }

    setPersistenceMessage(
      result.persistence.profile === 'memory-only'
        ? getPersistenceMessage('storage-unavailable')
        : null,
    );
    setFormError(null);
    setStage('complete');
  }

  return (
    <div className="onboarding-content">
      {stage === 'complete' && profile ? (
        <DiscoveryScreen owner={owner} />
      ) : (
        <section
          id="overview"
          className="intro-panel onboarding-panel"
          aria-labelledby="page-title"
        >
          {stage === 'welcome' ? (
            <>
              <div className="onboarding-copy">
                <p className="eyebrow">MealMap · food-delivery simulation</p>
                <h1 id="page-title" ref={headingRef} tabIndex={-1}>
                  Welcome to MealMap
                </h1>
                <p className="intro-copy">
                  Explore a local demo with fictional restaurants and menu items.
                  Start with a fictional name; no account is created.
                </p>
                <button
                  className="button-primary"
                  type="button"
                  onClick={() => setStage('name')}
                >
                  Continue as demo
                </button>
              </div>
              <img className="hero-image" src={heroImage} alt="" aria-hidden="true" />
            </>
          ) : null}

          {stage === 'name' ? (
            <div className="onboarding-form-panel">
              <p className="eyebrow">Demo entry · no account</p>
              <h1 id="page-title" ref={headingRef} tabIndex={-1}>
                Enter a demo name
              </h1>
              <p className="intro-copy">
                A fictional name is used only for this demo session; it does not
                create an account.
              </p>
              <form noValidate onSubmit={handleNameSubmit}>
                <label className="field-label" htmlFor="demo-name">
                  Fictional demo name
                </label>
                <p className="field-help" id="demo-name-help">
                  Use a fictional name only. Do not enter your real name, email,
                  phone number, or password.
                </p>
                <input
                  id="demo-name"
                  className="text-input"
                  type="text"
                  name="demo-name"
                  autoComplete="off"
                  required
                  value={displayName}
                  aria-invalid={formError ? true : undefined}
                  aria-describedby={
                    formError ? 'demo-name-help demo-name-error' : 'demo-name-help'
                  }
                  onChange={(event) => setDisplayName(event.currentTarget.value)}
                />
                {formError ? (
                  <p className="field-error" id="demo-name-error" role="alert">
                    {formError}
                  </p>
                ) : null}
                <div className="button-row">
                  <button
                    className="button-secondary"
                    type="button"
                    onClick={() => {
                      setFormError(null);
                      setStage('welcome');
                    }}
                  >
                    Back
                  </button>
                  <button className="button-primary" type="submit">
                    Continue to location selection
                  </button>
                </div>
              </form>
            </div>
          ) : null}

          {stage === 'location' ? (
            <div className="onboarding-form-panel">
              <p className="eyebrow">Choose your sample location</p>
              <h1 id="page-title" ref={headingRef} tabIndex={-1}>
                Where would you like to browse?
              </h1>
              <p className="intro-copy">
                Choose a city to finish setting up this demo. Restaurants are not
                available until a location is selected.
              </p>
              <form noValidate onSubmit={handleLocationSubmit}>
                <fieldset className="location-fieldset">
                  <legend className="field-label">Sample locations</legend>
                  <div className="location-options">
                    {catalog.locations.map((location) => (
                      <label
                        className={`location-option${selectedCity === location.city ? ' location-option--selected' : ''}`}
                        key={location.id}
                      >
                        <input
                          type="radio"
                          name="selected-city"
                          value={location.city}
                          aria-label={`${location.city} (${location.stateAbbreviation})`}
                          checked={selectedCity === location.city}
                          onChange={(event) => {
                            const city = event.currentTarget.value;
                            if (isSampleCity(city)) {
                              setSelectedCity(city);
                              setFormError(null);
                            }
                          }}
                        />
                        <span>
                          <span className="location-city">{location.city}</span>
                          <span className="location-state">{location.stateAbbreviation}</span>
                        </span>
                      </label>
                    ))}
                  </div>
                </fieldset>
                {formError ? (
                  <p className="field-error" role="alert">
                    {formError}
                  </p>
                ) : null}
                <div className="button-row">
                  <button
                    className="button-secondary"
                    type="button"
                    onClick={() => {
                      setFormError(null);
                      setStage('name');
                    }}
                  >
                    Back
                  </button>
                  <button className="button-primary" type="submit" disabled={!selectedCity}>
                    Continue with this location
                  </button>
                </div>
              </form>
            </div>
          ) : null}
        </section>
      )}

      {persistenceMessage ? (
        <p className="session-notice" role="status">
          {persistenceMessage}
        </p>
      ) : null}

      <section id="demo-details" className="demo-details" aria-labelledby="demo-details-title">
        <div>
          <p className="eyebrow">Fictional demo only</p>
          <h2 id="demo-details-title">No sign-in or real personal details</h2>
          <p>
            MealMap creates no account. Use a fictional display name and do not
            enter real personal information.
          </p>
        </div>
        <div>
          <h3>Current browser session only</h3>
          <p>
            Your demo profile and activity are kept for this browser session and
            are lost when it ends. You will need to enter a demo name again in a
            new session.
          </p>
        </div>
      </section>
    </div>
  );
}
