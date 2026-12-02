import { POPULARITY_SORT_ORDER } from './types';
import type {
  Catalog,
  CatalogLocation,
  CatalogMenuItem,
  CatalogMenuSet,
  CatalogRestaurant,
  CatalogValidationResult,
  DietaryClass,
  DeliveryStatus,
  MenuAvailability,
  PopularityTier,
  RestaurantCuisine,
  StateAbbreviation,
} from './types';

const REQUIRED_LOCATIONS = [
  { id: 'chennai', city: 'Chennai', stateAbbreviation: 'TN' },
  { id: 'bengaluru', city: 'Bengaluru', stateAbbreviation: 'KA' },
  { id: 'hyderabad', city: 'Hyderabad', stateAbbreviation: 'TS' },
  { id: 'kochi', city: 'Kochi', stateAbbreviation: 'KL' },
  { id: 'thiruvananthapuram', city: 'Thiruvananthapuram', stateAbbreviation: 'KL' },
  { id: 'coimbatore', city: 'Coimbatore', stateAbbreviation: 'TN' },
  { id: 'madurai', city: 'Madurai', stateAbbreviation: 'TN' },
  { id: 'mysuru', city: 'Mysuru', stateAbbreviation: 'KA' },
  { id: 'visakhapatnam', city: 'Visakhapatnam', stateAbbreviation: 'AP' },
  { id: 'vijayawada', city: 'Vijayawada', stateAbbreviation: 'AP' },
] as const;

const REQUIRED_MENUS = [
  { id: 'masala-dosa', name: 'Masala Dosa' },
  { id: 'plain-dosa', name: 'Plain Dosa' },
  { id: 'idli', name: 'Idli' },
  { id: 'medu-vada', name: 'Medu Vada' },
  { id: 'pesarattu', name: 'Pesarattu' },
  { id: 'pongal', name: 'Pongal' },
  { id: 'upma', name: 'Upma' },
  { id: 'sambar-rice', name: 'Sambar Rice' },
  { id: 'curd-rice', name: 'Curd Rice' },
  { id: 'chicken-biryani', name: 'Chicken Biryani' },
  { id: 'chicken-curry', name: 'Chicken Curry' },
  { id: 'paneer-butter-masala', name: 'Paneer Butter Masala' },
  { id: 'veg-thali', name: 'Veg Thali' },
  { id: 'filter-coffee', name: 'Filter Coffee' },
  { id: 'gulab-jamun', name: 'Gulab Jamun' },
] as const;

const REQUIRED_RESTAURANTS: Readonly<Record<string, readonly string[]>> = {
  chennai: [
    'Amma Kitchen', 'Idli House', 'Dosa Corner', 'Andhra Ruchulu', 'Tiffin Town',
    'Udupi Treats', 'Madras Meals', 'Sambar Spot', 'Filter Coffee House', 'Banana Leaf',
  ],
  bengaluru: [
    'Ruchi Tiffins', 'Annam Kitchen', 'South Feast', 'Chutney House', 'Masala Dosa Hub',
    'Telugu Thali', 'Pongal Point', 'Spice Route', 'Chennai Cafe', 'Ooru Kitchen',
  ],
  hyderabad: [
    'Rayalaseema Ruchulu', 'Mysore Meals', 'Kerala Kitchen', 'Tamil Taste', 'Coastal Flavours',
    'Andhra Aroma', 'Tiffin Express', 'Ghee Roast Cafe', 'Millet Meals', 'Hot Idli',
  ],
  kochi: [
    'Village Kitchen', 'Namma Ooru', 'Karnataka Cafe', 'Spicy Chettinad', 'Royal Andhra',
    'Curry Leaves', 'Swaad South', 'Tasty Tiffins', 'Rice & Spice', 'Breakfast Bay',
  ],
  thiruvananthapuram: [
    'Pesarattu Point', 'Rasam Restaurant', 'Avakaya Kitchen', 'Biryani Brothers',
    'Chicken Curry House', 'Royal Biryani', 'Pepper Chicken Hub', 'Gongura Kitchen',
    'Puliogare Point', 'Spicy Village',
  ],
  coimbatore: [
    'Spice Leaf', 'Royal Dosa', 'South Spice', 'Curry Pot', 'Rice Bowl', 'Masala Street',
    'Andhra Kitchen', 'Coconut Cafe', 'Ruchi Restaurant', 'Spice Garden',
  ],
  madurai: [
    'Tasty Thali', 'Village Meals', 'Nellore Spice', 'Tirupati Tiffins', 'Coastal Kitchen',
    'Royal Rasoi', 'Food Junction', 'Curry House', 'Spicy Andhra', 'Idli Junction',
  ],
  mysuru: [
    'Dosa Express', 'Village Spice', 'Annam Cafe', 'Sambar House', 'Food Street',
    'Southern Bites', 'Curry Corner', 'Spice Bowl', 'Traditional Taste', 'Nellore Kitchen',
  ],
  visakhapatnam: [
    'Madurai Meals', 'Guntur Spice', 'Kurnool Kitchen', 'Kanchi Kitchen',
    'Temple Town Tiffins', 'Udupi Palace', 'Coconut Leaf', 'South Village', 'Spice Square',
    'Ragi House',
  ],
  vijayawada: [
    'Ghee Pot', 'Masala Meals', 'Traditional Kitchen', 'Tasty Andhra', 'Sambar Junction',
    'Ooru Tiffins', 'South Indian Cafe', 'Annam Bhojanam', 'Ruchi Palace', 'Ruchi Suchi',
  ],
};

const CUISINES: readonly RestaurantCuisine[] = [
  'North Indian',
  'South Indian',
  'Chinese',
  'Arabian',
];
const DELIVERY_STATUSES: readonly DeliveryStatus[] = ['delivering', 'not-delivering'];
const POPULARITY_TIERS: readonly PopularityTier[] = POPULARITY_SORT_ORDER;
const DIETARY_CLASSES: readonly DietaryClass[] = ['vegetarian', 'non-vegetarian'];
const MENU_AVAILABILITIES: readonly MenuAvailability[] = ['available', 'unavailable'];

class InvalidCatalog extends Error {
  constructor(
    readonly path: string,
    message: string,
  ) {
    super(message);
  }
}

function reject(path: string, message: string): never {
  throw new InvalidCatalog(path, message);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function recordAt(
  value: unknown,
  path: string,
  requiredKeys: readonly string[],
  optionalKeys: readonly string[] = [],
): Record<string, unknown> {
  if (!isRecord(value)) {
    reject(path, 'Expected an object record.');
  }
  const keys = Object.keys(value);
  const allowed = [...requiredKeys, ...optionalKeys];
  if (
    !requiredKeys.every((key) => Object.prototype.hasOwnProperty.call(value, key)) ||
    keys.some((key) => !allowed.includes(key))
  ) {
    reject(path, 'Record has missing or unsupported fields.');
  }
  return value;
}

function arrayAt(value: unknown, path: string): unknown[] {
  if (!Array.isArray(value)) {
    reject(path, 'Expected an array.');
  }
  for (let index = 0; index < value.length; index += 1) {
    if (!Object.prototype.hasOwnProperty.call(value, index)) {
      reject(`${path}[${index}]`, 'Sparse arrays are not valid catalog data.');
    }
  }
  return value;
}

function stringAt(value: unknown, path: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    reject(path, 'Expected a non-blank string.');
  }
  return value;
}

function enumAt<T extends string>(
  value: unknown,
  allowed: readonly T[],
  path: string,
): T {
  const matched = allowed.find((entry) => entry === value);
  if (!matched) {
    reject(path, `Expected one of: ${allowed.join(', ')}.`);
  }
  return matched;
}

function unique(values: readonly string[], path: string): void {
  if (new Set(values).size !== values.length) {
    reject(path, 'Values must be unique.');
  }
}

function exactList<T>(actual: readonly T[], expected: readonly T[], path: string): void {
  if (actual.length !== expected.length || actual.some((value, index) => value !== expected[index])) {
    reject(path, 'List does not match the approved values and order.');
  }
}

function optionalImageRef(
  record: Record<string, unknown>,
  path: string,
): string | undefined {
  if (!Object.prototype.hasOwnProperty.call(record, 'imageRef')) {
    return undefined;
  }
  const imageRef = stringAt(record.imageRef, `${path}.imageRef`);
  if (
    imageRef.startsWith('/') ||
    imageRef.includes('\\') ||
    imageRef.split('/').some((part) => part === '..') ||
    /^[a-z][a-z\d+.-]*:/i.test(imageRef)
  ) {
    reject(`${path}.imageRef`, 'Image references must be relative local paths.');
  }
  return imageRef;
}

function parseLocation(value: unknown, index: number): CatalogLocation {
  const path = `locations[${index}]`;
  const record = recordAt(value, path, ['id', 'city', 'stateAbbreviation']);
  return {
    id: stringAt(record.id, `${path}.id`),
    city: stringAt(record.city, `${path}.city`),
    stateAbbreviation: enumAt(
      record.stateAbbreviation,
      ['TN', 'KA', 'TS', 'KL', 'AP'],
      `${path}.stateAbbreviation`,
    ),
  };
}

function parseMenuItem(value: unknown, index: number): CatalogMenuItem {
  const path = `menuItems[${index}]`;
  const record = recordAt(
    value,
    path,
    ['id', 'name', 'description', 'priceInr', 'dietaryClass', 'popularityTier', 'availability'],
    ['imageRef'],
  );
  if (
    typeof record.priceInr !== 'number' ||
    !Number.isSafeInteger(record.priceInr) ||
    record.priceInr <= 0
  ) {
    reject(`${path}.priceInr`, 'Price must be a positive safe integer in INR.');
  }
  const imageRef = optionalImageRef(record, path);
  return {
    id: stringAt(record.id, `${path}.id`),
    name: stringAt(record.name, `${path}.name`),
    description: stringAt(record.description, `${path}.description`),
    priceInr: record.priceInr,
    dietaryClass: enumAt(record.dietaryClass, DIETARY_CLASSES, `${path}.dietaryClass`),
    popularityTier: enumAt(
      record.popularityTier,
      POPULARITY_TIERS,
      `${path}.popularityTier`,
    ),
    availability: enumAt(
      record.availability,
      MENU_AVAILABILITIES,
      `${path}.availability`,
    ),
    ...(imageRef === undefined ? {} : { imageRef }),
  };
}

function parseMenuSet(value: unknown, index: number): CatalogMenuSet {
  const path = `menuSets[${index}]`;
  const record = recordAt(value, path, ['id', 'menuItemIds']);
  const menuItemIds = arrayAt(record.menuItemIds, `${path}.menuItemIds`).map((id, itemIndex) =>
    stringAt(id, `${path}.menuItemIds[${itemIndex}]`),
  );
  return {
    id: stringAt(record.id, `${path}.id`),
    menuItemIds,
  };
}

function parseRestaurant(value: unknown, index: number): CatalogRestaurant {
  const path = `restaurants[${index}]`;
  const record = recordAt(
    value,
    path,
    [
      'id',
      'locationId',
      'name',
      'description',
      'cuisine',
      'deliveryStatus',
      'popularityTier',
      'menuSetId',
    ],
    ['imageRef'],
  );
  const imageRef = optionalImageRef(record, path);
  return {
    id: stringAt(record.id, `${path}.id`),
    locationId: stringAt(record.locationId, `${path}.locationId`),
    name: stringAt(record.name, `${path}.name`),
    description: stringAt(record.description, `${path}.description`),
    cuisine: enumAt(record.cuisine, CUISINES, `${path}.cuisine`),
    deliveryStatus: enumAt(
      record.deliveryStatus,
      DELIVERY_STATUSES,
      `${path}.deliveryStatus`,
    ),
    popularityTier: enumAt(
      record.popularityTier,
      POPULARITY_TIERS,
      `${path}.popularityTier`,
    ),
    menuSetId: stringAt(record.menuSetId, `${path}.menuSetId`),
    ...(imageRef === undefined ? {} : { imageRef }),
  };
}

function includesAll<T extends string>(actual: readonly T[], required: readonly T[]): boolean {
  return required.every((value) => actual.includes(value));
}

function validateCatalogOrReject(value: unknown): Catalog {
  const root = recordAt(value, '$', ['version', 'locations', 'restaurants', 'menuItems', 'menuSets']);
  if (root.version !== 1) {
    reject('version', 'Unsupported catalog version.');
  }

  const locations = arrayAt(root.locations, 'locations').map(parseLocation);
  if (locations.length !== REQUIRED_LOCATIONS.length) {
    reject('locations', 'Catalog must contain exactly 10 approved locations.');
  }
  exactList(
    locations.map((location) => `${location.id}|${location.city}|${location.stateAbbreviation}`),
    REQUIRED_LOCATIONS.map(
      (location) => `${location.id}|${location.city}|${location.stateAbbreviation}`,
    ),
    'locations',
  );
  unique(locations.map((location) => location.id), 'locations.id');

  const menuItems = arrayAt(root.menuItems, 'menuItems').map(parseMenuItem);
  if (menuItems.length !== REQUIRED_MENUS.length) {
    reject('menuItems', 'Catalog must contain exactly the 15 approved menu items.');
  }
  exactList(
    menuItems.map((item) => `${item.id}|${item.name}`),
    REQUIRED_MENUS.map((item) => `${item.id}|${item.name}`),
    'menuItems',
  );
  unique(menuItems.map((item) => item.id), 'menuItems.id');
  unique(menuItems.map((item) => item.name), 'menuItems.name');
  if (
    !includesAll(
      menuItems.map((item) => item.dietaryClass),
      DIETARY_CLASSES,
    )
  ) {
    reject('menuItems.dietaryClass', 'Both approved dietary classifications must be represented.');
  }
  if (
    !includesAll(
      menuItems.map((item) => item.availability),
      MENU_AVAILABILITIES,
    )
  ) {
    reject('menuItems.availability', 'Both availability states must be represented.');
  }
  if (
    !includesAll(
      menuItems.map((item) => item.popularityTier),
      POPULARITY_TIERS,
    )
  ) {
    reject('menuItems.popularityTier', 'Both popularity tiers must be represented.');
  }

  const menuSets = arrayAt(root.menuSets, 'menuSets').map(parseMenuSet);
  if (menuSets.length !== 1 || menuSets[0].id !== 'shared-menu-v1') {
    reject('menuSets', 'Exactly one approved shared menu set is required.');
  }
  exactList(menuSets[0].menuItemIds, REQUIRED_MENUS.map((item) => item.id), 'menuSets[0].menuItemIds');
  unique(menuSets.map((menuSet) => menuSet.id), 'menuSets.id');
  const menuIds = new Set(menuItems.map((item) => item.id));
  for (const [index, itemId] of menuSets[0].menuItemIds.entries()) {
    if (!menuIds.has(itemId)) {
      reject(`menuSets[0].menuItemIds[${index}]`, `Unknown menu item reference "${itemId}".`);
    }
  }

  const restaurants = arrayAt(root.restaurants, 'restaurants').map(parseRestaurant);
  if (restaurants.length !== 100) {
    reject('restaurants', 'Catalog must contain exactly 100 restaurants.');
  }
  unique(restaurants.map((restaurant) => restaurant.id), 'restaurants.id');
  unique(restaurants.map((restaurant) => restaurant.name), 'restaurants.name');
  const locationIds = new Set(locations.map((location) => location.id));
  const menuSetIds = new Set(menuSets.map((menuSet) => menuSet.id));
  const seenRestaurantNames: string[] = [];
  for (const [index, restaurant] of restaurants.entries()) {
    if (!locationIds.has(restaurant.locationId)) {
      reject(
        `restaurants[${index}].locationId`,
        `Unknown location reference "${restaurant.locationId}".`,
      );
    }
    if (!menuSetIds.has(restaurant.menuSetId)) {
      reject(
        `restaurants[${index}].menuSetId`,
        `Unknown menu-set reference "${restaurant.menuSetId}".`,
      );
    }
    seenRestaurantNames.push(restaurant.name);
  }
  for (const location of locations) {
    const actualNames = restaurants
      .filter((restaurant) => restaurant.locationId === location.id)
      .map((restaurant) => restaurant.name);
    const expectedNames = REQUIRED_RESTAURANTS[location.id];
    if (!expectedNames || actualNames.length !== 10) {
      reject(`restaurants.${location.id}`, 'Each approved location must have exactly 10 restaurants.');
    }
    exactList(actualNames, expectedNames, `restaurants.${location.id}`);
  }
  exactList(
    seenRestaurantNames,
    Object.values(REQUIRED_RESTAURANTS).flat(),
    'restaurants',
  );
  if (
    !includesAll(
      restaurants.map((restaurant) => restaurant.cuisine),
      CUISINES,
    )
  ) {
    reject('restaurants.cuisine', 'All four approved cuisine labels must be represented.');
  }
  if (
    !includesAll(
      restaurants.map((restaurant) => restaurant.deliveryStatus),
      DELIVERY_STATUSES,
    )
  ) {
    reject('restaurants.deliveryStatus', 'Both delivery states must be represented.');
  }
  if (
    !includesAll(
      restaurants.map((restaurant) => restaurant.popularityTier),
      POPULARITY_TIERS,
    )
  ) {
    reject('restaurants.popularityTier', 'Both popularity tiers must be represented.');
  }

  return { version: 1, locations, restaurants, menuItems, menuSets };
}

/**
 * Validate catalog data. Known validation failures are returned as results;
 * unexpected exceptions are rethrown.
 */
export function validateCatalog(value: unknown): CatalogValidationResult {
  try {
    return { success: true, value: validateCatalogOrReject(value) };
  } catch (error) {
    if (!(error instanceof InvalidCatalog)) {
      throw error;
    }
    return {
      success: false,
      error: {
        code: 'invalid-catalog',
        message: error.message,
        path: error.path,
      },
    };
  }
}
