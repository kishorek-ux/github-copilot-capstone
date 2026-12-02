import { useState } from 'react';
import type { FormEvent } from 'react';
import type { Catalog } from '../../domain/catalog';
import {
  cityChangeConsentToken,
} from '../../state/appStateOwner';
import type { AppStateOwner } from '../../state/appStateOwner';
import { SAMPLE_CITIES } from '../../state/sessionStore';
import type {
  CartLine,
  DemoProfile,
  DietaryPreference,
  SampleCity,
} from '../../state/sessionStore';

type PendingCityChange = {
  profile: DemoProfile;
  consentToken: string;
  cart: CartLine[];
};

type ProfileEditorProps = {
  owner: AppStateOwner;
  catalog: Catalog;
  profile: DemoProfile;
  onClose: () => void;
};

const DIETARY_OPTIONS: { value: DietaryPreference | ''; label: string }[] = [
  { value: '', label: 'No preference' },
  { value: 'vegetarian', label: 'Vegetarian' },
  { value: 'non-vegetarian', label: 'Non-vegetarian' },
];

function isSampleCity(value: string): value is SampleCity {
  return (SAMPLE_CITIES as readonly string[]).includes(value);
}

function cartLineLabel(line: CartLine, catalog: Catalog): string {
  const restaurant =
    catalog.restaurants.find((entry) => entry.id === line.restaurantId)?.name ??
    line.restaurantId;
  const item =
    catalog.menuItems.find((entry) => entry.id === line.offeringId)?.name ??
    line.offeringId;
  const schedule = line.scheduledFor ? ` (scheduled label: ${line.scheduledFor})` : '';
  return `${line.quantity} × ${item} from ${restaurant}${schedule}`;
}

export function ProfileEditor({
  owner,
  catalog,
  profile,
  onClose,
}: ProfileEditorProps) {
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [selectedCity, setSelectedCity] = useState<SampleCity>(profile.selectedCity);
  const [dietaryPreference, setDietaryPreference] = useState<DietaryPreference | ''>(
    profile.dietaryPreference ?? '',
  );
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, setPending] = useState<PendingCityChange | null>(null);

  function makeProfile(): DemoProfile | null {
    const name = displayName.trim();
    if (!name) {
      setError('Enter a fictional display name to save your profile.');
      return null;
    }
    return {
      displayName: name,
      selectedCity,
      ...(dietaryPreference ? { dietaryPreference } : {}),
    };
  }

  function finishProfileUpdate(nextProfile: DemoProfile) {
    if (nextProfile.selectedCity !== owner.getState().activeCity) {
      requestCityChange(nextProfile);
      return;
    }
    const result = owner.setProfile(nextProfile);
    if (!result.accepted) {
      setError(result.message ?? 'Your profile could not be saved. Please try again.');
      return;
    }
    setError(null);
    setNotice('Profile updated for this browser session.');
  }

  function applyCityChange(
    nextProfile: DemoProfile,
    consentToken: string,
    confirmed: boolean,
  ) {
    const result = owner.commitCityConfirm({
      kind: 'city-confirm',
      profile: nextProfile,
      consentToken,
      confirmed,
    });
    if (result.accepted && result.changed) {
      setError(null);
      setNotice('Profile and active browsing city updated. The cart and checkout address draft were cleared.');
      setPending(null);
      return;
    }

    const latest = owner.getState();
    const latestToken = cityChangeConsentToken(latest);
    if (latestToken !== consentToken && latest.profile) {
      if (latest.cart.length === 0) {
        applyCityChange(nextProfile, latestToken, false);
      } else {
        setPending({
          profile: nextProfile,
          consentToken: latestToken,
          cart: latest.cart,
        });
        setError(null);
        setNotice('Your cart changed. Review the current cart and confirm again.');
      }
      return;
    }

    setError(result.message ?? 'Your profile could not be updated. Please review and try again.');
  }

  function requestCityChange(nextProfile: DemoProfile) {
    const latest = owner.getState();
    if (!latest.profile || !latest.activeCity) {
      setError('Choose a sample city before editing your profile.');
      return;
    }
    const consentToken = cityChangeConsentToken(latest);
    if (latest.cart.length > 0) {
      setPending({ profile: nextProfile, consentToken, cart: latest.cart });
      setError(null);
      setNotice(null);
      return;
    }
    applyCityChange(nextProfile, consentToken, false);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setNotice(null);
    const nextProfile = makeProfile();
    if (nextProfile) {
      finishProfileUpdate(nextProfile);
    }
  }

  function handleConfirmation() {
    if (pending) {
      applyCityChange(pending.profile, pending.consentToken, true);
    }
  }

  function resetFormFromCurrentProfile() {
    const latestProfile = owner.getState().profile;
    if (latestProfile) {
      setDisplayName(latestProfile.displayName);
      setSelectedCity(latestProfile.selectedCity);
      setDietaryPreference(latestProfile.dietaryPreference ?? '');
    }
    setPending(null);
    setError(null);
    setNotice(null);
  }

  return (
    <section className="profile-editor" aria-labelledby="profile-editor-title">
      <h2 id="profile-editor-title">Edit demo profile</h2>
      <p className="field-help">
        Use fictional demo details only. Your profile is saved for this browser session.
      </p>
      <form noValidate onSubmit={handleSubmit}>
        <div className="profile-fields">
          <div>
            <label className="field-label" htmlFor="profile-display-name">
              Fictional display name
            </label>
            <input
              id="profile-display-name"
              className="text-input"
              type="text"
              autoComplete="off"
              value={displayName}
              onChange={(event) => setDisplayName(event.currentTarget.value)}
            />
          </div>
          <div>
            <label className="field-label" htmlFor="profile-city">
              Selected sample city
            </label>
            <select
              id="profile-city"
              value={selectedCity}
              onChange={(event) => {
                if (isSampleCity(event.currentTarget.value)) {
                  setSelectedCity(event.currentTarget.value);
                }
              }}
            >
              {catalog.locations.map((location) => (
                <option key={location.id} value={location.city}>
                  {location.city}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="field-label" htmlFor="profile-dietary-preference">
              Optional dietary preference
            </label>
            <select
              id="profile-dietary-preference"
              value={dietaryPreference}
              onChange={(event) => {
                const value = event.currentTarget.value;
                if (value === '' || value === 'vegetarian' || value === 'non-vegetarian') {
                  setDietaryPreference(value);
                }
              }}
            >
              {DIETARY_OPTIONS.map((option) => (
                <option key={option.label} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {error ? <p className="field-error" role="alert">{error}</p> : null}
        {notice ? <p className="session-notice" role="status">{notice}</p> : null}

        {pending ? (
          <section className="city-change-confirmation" aria-labelledby="city-change-title">
            <h3 id="city-change-title">
              Change sample city to {pending.profile.selectedCity}?
            </h3>
            <p>
              Confirming clears the entire cart and checkout address draft, then switches
              discovery to {pending.profile.selectedCity}.
            </p>
            <p>The current cart that will be cleared:</p>
            <ul>
              {pending.cart.map((line) => (
                <li key={`${line.restaurantId}:${line.offeringId}`}>
                  {cartLineLabel(line, catalog)}
                </li>
              ))}
            </ul>
            <div className="button-row">
              <button className="button-primary" type="button" onClick={handleConfirmation}>
                Confirm city change and clear cart
              </button>
              <button
                className="button-secondary"
                type="button"
                onClick={resetFormFromCurrentProfile}
              >
                Cancel city change
              </button>
            </div>
          </section>
        ) : (
          <div className="button-row">
            <button className="button-primary" type="submit">Save profile</button>
            <button className="button-secondary" type="button" onClick={onClose}>
              Cancel edits
            </button>
          </div>
        )}
      </form>
    </section>
  );
}
