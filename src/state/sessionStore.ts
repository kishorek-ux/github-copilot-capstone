export const SAMPLE_CITIES = [
  'Chennai',
  'Bengaluru',
  'Hyderabad',
  'Kochi',
  'Thiruvananthapuram',
  'Coimbatore',
  'Madurai',
  'Mysuru',
  'Visakhapatnam',
  'Vijayawada',
] as const;

export type SampleCity = (typeof SAMPLE_CITIES)[number];
export type DietaryPreference = 'vegetarian' | 'non-vegetarian' | 'no preference';

export interface DemoProfile {
  displayName: string;
  selectedCity: SampleCity;
  dietaryPreference?: DietaryPreference;
}

export interface CartLine {
  restaurantId: string;
  offeringId: string;
  quantity: number;
  scheduledFor?: string;
}

export type ItemLikeState = 'liked' | 'disliked' | 'cleared';
export type ItemLikes = Record<string, ItemLikeState>;

export interface ItemFeedback {
  rating: number;
  comment?: string;
}

export type ItemFeedbackById = Record<string, ItemFeedback>;

export interface FictionalAddress {
  houseOrBuilding: string;
  streetOrLocality: string;
  city: SampleCity;
}

export interface SessionOrder {
  orderId: string;
  createdAt: string;
  simulated: true;
  lines: CartLine[];
  address: FictionalAddress;
  subtotalPaise: number;
  deliveryFeePaise: number;
  taxPaise: number;
  totalPaise: number;
}

export interface SessionState {
  profile: DemoProfile | null;
  cart: CartLine[];
  likes: ItemLikes;
  restaurantFavorites: string[];
  feedback: ItemFeedbackById;
  orders: SessionOrder[];
}

export type SessionDomain = keyof SessionState;
export type RecoveryNotice =
  | 'missing'
  | 'malformed'
  | 'incompatible-version'
  | 'storage-unavailable'
  | 'invalid-write';
export type PersistenceStatus = 'session' | 'memory-only';

export interface ReadResult<D extends SessionDomain> {
  value: SessionState[D];
  notice: RecoveryNotice | null;
  persistence: PersistenceStatus;
}

export interface WriteResult<D extends SessionDomain> {
  accepted: boolean;
  value: SessionState[D];
  notice: RecoveryNotice | null;
  persistence: PersistenceStatus;
}

export interface SessionStore {
  read<D extends SessionDomain>(domain: D): ReadResult<D>;
  write<D extends SessionDomain>(domain: D, value: SessionState[D]): WriteResult<D>;
}

const ENVELOPE_VERSION = 1;
const STORAGE_PREFIX = 'mealmap:session:';
const DIETARY_PREFERENCES = ['vegetarian', 'non-vegetarian', 'no preference'] as const;
const LIKE_STATES = ['liked', 'disliked', 'cleared'] as const;
function isRecord(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    Object.getPrototypeOf(value) === Object.prototype
  );
}

function hasOnlyKeys(
  value: Record<string, unknown>,
  requiredKeys: readonly string[],
  optionalKeys: readonly string[] = [],
): boolean {
  const keys = Object.keys(value);
  return (
    requiredKeys.every((key) => Object.prototype.hasOwnProperty.call(value, key)) &&
    keys.every((key) => requiredKeys.includes(key) || optionalKeys.includes(key))
  );
}

function isSampleCity(value: unknown): value is SampleCity {
  return typeof value === 'string' && (SAMPLE_CITIES as readonly string[]).includes(value);
}

function isDietaryPreference(value: unknown): value is DietaryPreference {
  return (
    typeof value === 'string' &&
    (DIETARY_PREFERENCES as readonly string[]).includes(value)
  );
}

function isString(value: unknown): value is string {
  return typeof value === 'string';
}

function isNonBlankString(value: unknown): value is string {
  return isString(value) && value.trim().length > 0;
}

function isPaiseAmount(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

function isCartLine(value: unknown): value is CartLine {
  if (!isRecord(value) || !hasOnlyKeys(value, ['restaurantId', 'offeringId', 'quantity'], ['scheduledFor'])) {
    return false;
  }

  return (
    isNonBlankString(value.restaurantId) &&
    isNonBlankString(value.offeringId) &&
    typeof value.quantity === 'number' &&
    Number.isInteger(value.quantity) &&
    value.quantity >= 1 &&
    value.quantity <= 6 &&
    (!Object.prototype.hasOwnProperty.call(value, 'scheduledFor') ||
      isNonBlankString(value.scheduledFor))
  );
}

function isDemoProfile(value: unknown): value is DemoProfile | null {
  if (value === null) {
    return true;
  }
  if (!isRecord(value) || !hasOnlyKeys(value, ['displayName', 'selectedCity'], ['dietaryPreference'])) {
    return false;
  }

  return (
    isNonBlankString(value.displayName) &&
    isSampleCity(value.selectedCity) &&
    (!Object.prototype.hasOwnProperty.call(value, 'dietaryPreference') ||
      isDietaryPreference(value.dietaryPreference))
  );
}

function isCart(value: unknown): value is CartLine[] {
  if (!Array.isArray(value)) {
    return false;
  }
  for (let index = 0; index < value.length; index += 1) {
    const line = value[index];
    if (!Object.prototype.hasOwnProperty.call(value, index) || !isCartLine(line)) {
      return false;
    }
    if (
      value.some(
        (other, otherIndex) =>
          otherIndex < index &&
          other.restaurantId === line.restaurantId &&
          other.offeringId === line.offeringId,
      )
    ) {
      return false;
    }
  }
  return true;
}

function isItemLikes(value: unknown): value is ItemLikes {
  return (
    isRecord(value) &&
    Object.values(value).every(
      (state) => typeof state === 'string' && (LIKE_STATES as readonly string[]).includes(state),
    )
  );
}

function isItemFeedback(value: unknown): value is ItemFeedback {
  if (!isRecord(value) || !hasOnlyKeys(value, ['rating'], ['comment'])) {
    return false;
  }

  return (
    typeof value.rating === 'number' &&
    Number.isInteger(value.rating) &&
    value.rating >= 1 &&
    value.rating <= 5 &&
    (!Object.prototype.hasOwnProperty.call(value, 'comment') || isString(value.comment))
  );
}

function isFeedbackById(value: unknown): value is ItemFeedbackById {
  return isRecord(value) && Object.values(value).every(isItemFeedback);
}

function isFictionalAddress(value: unknown): value is FictionalAddress {
  return (
    isRecord(value) &&
    hasOnlyKeys(value, ['houseOrBuilding', 'streetOrLocality', 'city']) &&
    isNonBlankString(value.houseOrBuilding) &&
    isNonBlankString(value.streetOrLocality) &&
    isSampleCity(value.city)
  );
}

function isSessionOrder(value: unknown): value is SessionOrder {
  return (
    isRecord(value) &&
    hasOnlyKeys(value, [
      'orderId',
      'createdAt',
      'simulated',
      'lines',
      'address',
      'subtotalPaise',
      'deliveryFeePaise',
      'taxPaise',
      'totalPaise',
    ]) &&
    isNonBlankString(value.orderId) &&
    isNonBlankString(value.createdAt) &&
    value.simulated === true &&
    isCart(value.lines) &&
    isFictionalAddress(value.address) &&
    isPaiseAmount(value.subtotalPaise) &&
    isPaiseAmount(value.deliveryFeePaise) &&
    isPaiseAmount(value.taxPaise) &&
    isPaiseAmount(value.totalPaise)
  );
}

function isOrders(value: unknown): value is SessionOrder[] {
  return Array.isArray(value) && value.every(isSessionOrder);
}

function isDomainValue<D extends SessionDomain>(
  domain: D,
  value: unknown,
): value is SessionState[D] {
  switch (domain) {
    case 'profile':
      return isDemoProfile(value);
    case 'cart':
      return isCart(value);
    case 'likes':
      return isItemLikes(value);
    case 'restaurantFavorites':
      return (
        Array.isArray(value) &&
        value.every(isNonBlankString) &&
        new Set(value).size === value.length
      );
    case 'feedback':
      return isFeedbackById(value);
    case 'orders':
      return isOrders(value);
  }
}

export function isValidSessionValue<D extends SessionDomain>(
  domain: D,
  value: unknown,
): value is SessionState[D] {
  return isDomainValue(domain, value);
}

function defaultValue<D extends SessionDomain>(domain: D): SessionState[D] {
  const defaults: SessionState = {
    profile: null,
    cart: [],
    likes: {},
    restaurantFavorites: [],
    feedback: {},
    orders: [],
  };
  return structuredClone(defaults[domain]);
}

function cloneValue<T>(value: T): T {
  return structuredClone(value);
}

function getMemoryValue<D extends SessionDomain>(
  memoryValues: Map<SessionDomain, unknown>,
  domain: D,
): SessionState[D] {
  const value = memoryValues.get(domain);
  return value !== undefined && isDomainValue(domain, value)
    ? cloneValue(value)
    : defaultValue(domain);
}

function browserSessionStorage(): Storage | undefined {
  if (typeof window === 'undefined') {
    return undefined;
  }
  return window.sessionStorage;
}

export function createSessionStore(
  storageProvider: () => Storage | undefined = browserSessionStorage,
): SessionStore {
  const memoryValues = new Map<SessionDomain, unknown>();
  let storageUnavailable = false;

  function resolveStorage(): Storage | undefined {
    if (storageUnavailable) {
      return undefined;
    }

    try {
      const storage = storageProvider();
      if (!storage) {
        storageUnavailable = true;
        return undefined;
      }
      return storage;
    } catch {
      storageUnavailable = true;
      return undefined;
    }
  }

  function recover<D extends SessionDomain>(
    domain: D,
    notice: RecoveryNotice,
    persistence: PersistenceStatus,
  ): ReadResult<D> {
    const value = defaultValue(domain);
    memoryValues.set(domain, value);
    return { value: cloneValue(value), notice, persistence };
  }

  return {
    read<D extends SessionDomain>(domain: D): ReadResult<D> {
      const storage = resolveStorage();
      if (!storage) {
        const value = getMemoryValue(memoryValues, domain);
        return { value, notice: 'storage-unavailable', persistence: 'memory-only' };
      }

      let raw: string | null;
      try {
        raw = storage.getItem(`${STORAGE_PREFIX}${domain}`);
      } catch {
        storageUnavailable = true;
        const value = getMemoryValue(memoryValues, domain);
        return { value, notice: 'storage-unavailable', persistence: 'memory-only' };
      }

      if (raw === null) {
        return recover(domain, 'missing', 'session');
      }

      let parsed: unknown;
      try {
        parsed = JSON.parse(raw) as unknown;
      } catch (error) {
        if (!(error instanceof SyntaxError)) {
          throw error;
        }
        return recover(domain, 'malformed', 'session');
      }

      if (!isRecord(parsed) || !hasOnlyKeys(parsed, ['domain', 'version', 'data'])) {
        return recover(domain, 'malformed', 'session');
      }
      if (parsed.domain !== domain) {
        return recover(domain, 'malformed', 'session');
      }
      if (typeof parsed.version !== 'number' || !Number.isInteger(parsed.version)) {
        return recover(domain, 'malformed', 'session');
      }
      if (parsed.version !== ENVELOPE_VERSION) {
        return recover(domain, 'incompatible-version', 'session');
      }
      if (!isDomainValue(domain, parsed.data)) {
        return recover(domain, 'malformed', 'session');
      }

      const value = cloneValue(parsed.data);
      memoryValues.set(domain, cloneValue(value));
      return { value, notice: null, persistence: 'session' };
    },

    write<D extends SessionDomain>(domain: D, value: SessionState[D]): WriteResult<D> {
      if (!isDomainValue(domain, value)) {
        const current = getMemoryValue(memoryValues, domain);
        return {
          accepted: false,
          value: current,
          notice: 'invalid-write',
          persistence: storageUnavailable ? 'memory-only' : 'session',
        };
      }

      const safeValue = cloneValue(value);
      memoryValues.set(domain, cloneValue(safeValue));
      const storage = resolveStorage();
      if (!storage) {
        return {
          accepted: true,
          value: cloneValue(safeValue),
          notice: 'storage-unavailable',
          persistence: 'memory-only',
        };
      }

      const envelope = JSON.stringify({ domain, version: ENVELOPE_VERSION, data: safeValue });
      try {
        storage.setItem(`${STORAGE_PREFIX}${domain}`, envelope);
      } catch {
        storageUnavailable = true;
        return {
          accepted: true,
          value: cloneValue(safeValue),
          notice: 'storage-unavailable',
          persistence: 'memory-only',
        };
      }

      return { accepted: true, value: cloneValue(safeValue), notice: null, persistence: 'session' };
    },
  };
}

export const sessionStore = createSessionStore();
