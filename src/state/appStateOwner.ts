import { loadLocalCatalog, validateCatalog } from '../domain/catalog';
import type { Catalog, CatalogValidationError } from '../domain/catalog';
import {
  isValidSessionValue,
  sessionStore,
} from './sessionStore';
import type {
  CartLine,
  DemoProfile,
  PersistenceStatus,
  SampleCity,
  SessionOrder,
  SessionStore,
} from './sessionStore';

export interface CheckoutAddressDraft {
  houseOrBuilding: string;
  streetOrLocality: string;
}

export interface CanonicalAppState {
  profile: DemoProfile | null;
  /** Derived from profile.selectedCity; null until a profile has a selected city. */
  activeCity: SampleCity | null;
  cart: CartLine[];
  /** Page-memory only; this value is never written by the session adapter. */
  checkoutAddressDraft: CheckoutAddressDraft | null;
  orders: SessionOrder[];
  catalog: Catalog | null;
  catalogError: CatalogValidationError | null;
}

export function cityChangeConsentToken(
  state: Pick<
    CanonicalAppState,
    'profile' | 'activeCity' | 'cart' | 'checkoutAddressDraft' | 'catalog' | 'catalogError'
  >,
): string {
  return JSON.stringify({
    profile: state.profile,
    activeCity: state.activeCity,
    cart: state.cart,
    checkoutAddressDraft: state.checkoutAddressDraft,
    catalog: state.catalog,
    catalogError: state.catalogError,
  });
}

export interface CityConfirmIntent {
  kind: 'city-confirm';
  profile: DemoProfile;
  /** Opaque freshness token; the handler still bases the transition on latest state. */
  consentToken: string;
  confirmed: boolean;
}

export interface CheckoutCommitIntent {
  kind: 'checkout';
  outcome: 'success' | 'failure';
}

export interface ReorderIntent {
  kind: 'reorder';
  orderId: string;
}

export type AppStateCommandIntent =
  | CityConfirmIntent
  | CheckoutCommitIntent
  | ReorderIntent;

export type AppStateCommandDecision =
  | { kind: 'publish'; nextState: CanonicalAppState; value?: unknown }
  | { kind: 'no-change'; value?: unknown; message?: string };

export type AppStateCommandHandler<Intent extends AppStateCommandIntent> = (
  latestState: Readonly<CanonicalAppState>,
  intent: Intent,
) => AppStateCommandDecision;

export interface AppStateCommandHandlers {
  cityConfirm?: AppStateCommandHandler<CityConfirmIntent>;
  checkout?: AppStateCommandHandler<CheckoutCommitIntent>;
  reorder?: AppStateCommandHandler<ReorderIntent>;
}

export type StateOwnerError =
  | 'command-unavailable'
  | 'invalid-intent'
  | 'invalid-state'
  | 'city-change-requires-command';

export interface StateOwnerResult {
  accepted: boolean;
  changed: boolean;
  state: CanonicalAppState;
  value?: unknown;
  message?: string;
  error?: StateOwnerError;
  persistence: Partial<Record<'profile' | 'cart' | 'orders', PersistenceStatus>>;
}

export interface AppStateOwner {
  getState(): CanonicalAppState;
  setProfile(profile: DemoProfile | null): StateOwnerResult;
  setCart(cart: CartLine[]): StateOwnerResult;
  setCheckoutAddressDraft(draft: CheckoutAddressDraft | null): StateOwnerResult;
  setCatalog(catalog: unknown): StateOwnerResult;
  commitCityConfirm(intent: CityConfirmIntent): StateOwnerResult;
  commitCheckout(intent: CheckoutCommitIntent): StateOwnerResult;
  commitReorder(intent: ReorderIntent): StateOwnerResult;
  subscribe(listener: (state: CanonicalAppState) => void): () => void;
}

export interface CreateAppStateOwnerOptions {
  store?: SessionStore;
  /** An unknown value is validated before it becomes canonical state. */
  catalog?: unknown;
  commandHandlers?: AppStateCommandHandlers;
}

const PERSISTED_DOMAINS = ['profile', 'cart', 'orders'] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isAddressDraft(value: unknown): value is CheckoutAddressDraft | null {
  return (
    value === null ||
    (isRecord(value) &&
      Object.keys(value).length === 2 &&
      Object.prototype.hasOwnProperty.call(value, 'houseOrBuilding') &&
      Object.prototype.hasOwnProperty.call(value, 'streetOrLocality') &&
      typeof value.houseOrBuilding === 'string' &&
      typeof value.streetOrLocality === 'string')
  );
}

function isCatalogError(value: unknown): value is CatalogValidationError {
  return (
    isRecord(value) &&
    Object.keys(value).length === 3 &&
    value.code === 'invalid-catalog' &&
    typeof value.message === 'string' &&
    typeof value.path === 'string'
  );
}

function clone<T>(value: T): T {
  return structuredClone(value);
}

function cloneState(state: CanonicalAppState): CanonicalAppState {
  return clone(state);
}

function cartBelongsToCity(
  cart: readonly CartLine[],
  catalog: Catalog | null,
  city: SampleCity | null,
): boolean {
  if (cart.length === 0) {
    return true;
  }
  if (!catalog || !city) {
    return false;
  }
  const location = catalog.locations.find((entry) => entry.city === city);
  return Boolean(
    location &&
      cart.every((line) =>
        catalog.restaurants.some(
          (restaurant) =>
            restaurant.id === line.restaurantId &&
            restaurant.locationId === location.id,
        ),
      ),
  );
}

function isCanonicalState(value: unknown): value is CanonicalAppState {
  if (
    !isRecord(value) ||
    Object.keys(value).length !== 7 ||
    !Object.prototype.hasOwnProperty.call(value, 'profile') ||
    !Object.prototype.hasOwnProperty.call(value, 'activeCity') ||
    !Object.prototype.hasOwnProperty.call(value, 'cart') ||
    !Object.prototype.hasOwnProperty.call(value, 'checkoutAddressDraft') ||
    !Object.prototype.hasOwnProperty.call(value, 'orders') ||
    !Object.prototype.hasOwnProperty.call(value, 'catalog') ||
    !Object.prototype.hasOwnProperty.call(value, 'catalogError') ||
    !isValidSessionValue('profile', value.profile) ||
    !isValidSessionValue('cart', value.cart) ||
    !isValidSessionValue('orders', value.orders) ||
    !isAddressDraft(value.checkoutAddressDraft)
  ) {
    return false;
  }

  const expectedCity = value.profile?.selectedCity ?? null;
  if (value.activeCity !== expectedCity) {
    return false;
  }
  if (value.catalog === null) {
    return isCatalogError(value.catalogError) &&
      cartBelongsToCity(
        value.cart as CartLine[],
        null,
        value.activeCity as SampleCity | null,
      );
  }
  const catalogResult = validateCatalog(value.catalog);
  return value.catalogError === null &&
    catalogResult.success &&
    cartBelongsToCity(
      value.cart as CartLine[],
      catalogResult.value,
      value.activeCity as SampleCity | null,
    );
}

function readInitialState(store: SessionStore, catalogInput: unknown): CanonicalAppState {
  const profile = store.read('profile').value;
  const catalogResult = validateCatalog(catalogInput);
  const catalog = catalogResult.success ? catalogResult.value : null;
  const storedCart = store.read('cart').value;
  const activeCity = profile?.selectedCity ?? null;
  const cart = cartBelongsToCity(storedCart, catalog, activeCity)
    ? storedCart
    : [];
  if (JSON.stringify(storedCart) !== JSON.stringify(cart)) {
    store.write('cart', cart);
  }
  return {
    profile,
    activeCity,
    cart,
    checkoutAddressDraft: null,
    orders: store.read('orders').value,
    catalog,
    catalogError: catalogResult.success ? null : catalogResult.error,
  };
}

function isIntent(value: unknown): value is AppStateCommandIntent {
  if (!isRecord(value) || typeof value.kind !== 'string') {
    return false;
  }
  switch (value.kind) {
    case 'city-confirm':
      return (
        isValidSessionValue('profile', value.profile) &&
        value.profile !== null &&
        typeof value.consentToken === 'string' &&
        typeof value.confirmed === 'boolean'
      );
    case 'checkout':
      return value.outcome === 'success' || value.outcome === 'failure';
    case 'reorder':
      return typeof value.orderId === 'string' && value.orderId.trim().length > 0;
    default:
      return false;
  }
}

function ownerResult(
  accepted: boolean,
  changed: boolean,
  state: CanonicalAppState,
  options: Omit<StateOwnerResult, 'accepted' | 'changed' | 'state' | 'persistence'> = {},
  persistence: StateOwnerResult['persistence'] = {},
): StateOwnerResult {
  return {
    accepted,
    changed,
    state: cloneState(state),
    ...options,
    persistence,
  };
}

export function createAppStateOwner(
  options: CreateAppStateOwnerOptions = {},
): AppStateOwner {
  const store = options.store ?? sessionStore;
  const catalogInput =
    Object.prototype.hasOwnProperty.call(options, 'catalog')
      ? options.catalog
      : (() => {
          const result = loadLocalCatalog();
          return result.success ? result.value : null;
        })();
  let current = readInitialState(store, catalogInput);
  const listeners = new Set<(state: CanonicalAppState) => void>();

  function persistChanges(
    before: CanonicalAppState,
    after: CanonicalAppState,
  ): StateOwnerResult['persistence'] | null {
    const persistence: StateOwnerResult['persistence'] = {};
    for (const domain of PERSISTED_DOMAINS) {
      if (JSON.stringify(before[domain]) === JSON.stringify(after[domain])) {
        continue;
      }
      const written = store.write(domain, after[domain]);
      if (!written.accepted) {
        return null;
      }
      persistence[domain] = written.persistence;
    }
    return persistence;
  }

  function publish(nextState: unknown, value?: unknown): StateOwnerResult {
    if (!isCanonicalState(nextState)) {
      return ownerResult(false, false, current, {
        error: 'invalid-state',
        message: 'The proposed state transition did not pass validation.',
      });
    }

    const next = cloneState(nextState);
    if (JSON.stringify(current) === JSON.stringify(next)) {
      return ownerResult(true, false, current, { value });
    }

    const persistence = persistChanges(current, next);
    if (persistence === null) {
      return ownerResult(false, false, current, {
        error: 'invalid-state',
        message: 'A session-state value could not be persisted.',
      });
    }

    current = next;
    for (const listener of listeners) {
      listener(cloneState(current));
    }
    return ownerResult(true, true, current, { value }, persistence);
  }

  function commit<Intent extends AppStateCommandIntent>(
    intent: Intent,
    handler: AppStateCommandHandler<Intent> | undefined,
  ): StateOwnerResult {
    if (!isIntent(intent) || !handler) {
      return ownerResult(false, false, current, {
        error: handler ? 'invalid-intent' : 'command-unavailable',
        message: handler
          ? 'The command intent is invalid.'
          : 'This command has no implementation yet.',
      });
    }

    const decision = handler(cloneState(current), clone(intent));
    if (decision.kind === 'no-change') {
      return ownerResult(true, false, current, {
        value: decision.value,
        message: decision.message,
      });
    }
    if (decision.kind !== 'publish') {
      return ownerResult(false, false, current, {
        error: 'invalid-state',
        message: 'The command did not return a valid transition.',
      });
    }
    return publish(decision.nextState, decision.value);
  }

  return {
    getState(): CanonicalAppState {
      return cloneState(current);
    },

    setProfile(profile: DemoProfile | null): StateOwnerResult {
      if (!isValidSessionValue('profile', profile)) {
        return ownerResult(false, false, current, {
          error: 'invalid-state',
          message: 'The profile did not pass validation.',
        });
      }
      if (
        current.profile !== null &&
        profile !== null &&
        current.profile.selectedCity !== profile.selectedCity
      ) {
        return ownerResult(false, false, current, {
          error: 'city-change-requires-command',
          message: 'A profile city change must use the city-confirm command.',
        });
      }
      return publish({
        ...current,
        profile: clone(profile),
        activeCity: profile?.selectedCity ?? null,
      });
    },

    setCart(cart: CartLine[]): StateOwnerResult {
      if (!isValidSessionValue('cart', cart)) {
        return ownerResult(false, false, current, {
          error: 'invalid-state',
          message: 'The cart did not pass validation.',
        });
      }
      if (!cartBelongsToCity(cart, current.catalog, current.activeCity)) {
        return ownerResult(false, false, current, {
          error: 'invalid-state',
          message: 'Cart items must belong to the active sample city.',
        });
      }
      return publish({ ...current, cart: clone(cart) });
    },

    setCheckoutAddressDraft(draft: CheckoutAddressDraft | null): StateOwnerResult {
      if (!isAddressDraft(draft)) {
        return ownerResult(false, false, current, {
          error: 'invalid-state',
          message: 'The checkout-address draft must contain string values.',
        });
      }
      return publish({ ...current, checkoutAddressDraft: clone(draft) });
    },

    setCatalog(catalog: unknown): StateOwnerResult {
      const result = validateCatalog(catalog);
      if (!result.success) {
        return ownerResult(false, false, current, {
          error: 'invalid-state',
          message: `${result.error.path}: ${result.error.message}`,
        });
      }
      return publish({
        ...current,
        catalog: result.value,
        catalogError: null,
      });
    },

    commitCityConfirm(intent: CityConfirmIntent): StateOwnerResult {
      return commit(intent, options.commandHandlers?.cityConfirm);
    },

    commitCheckout(intent: CheckoutCommitIntent): StateOwnerResult {
      return commit(intent, options.commandHandlers?.checkout);
    },

    commitReorder(intent: ReorderIntent): StateOwnerResult {
      return commit(intent, options.commandHandlers?.reorder);
    },

    subscribe(listener: (state: CanonicalAppState) => void): () => void {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

