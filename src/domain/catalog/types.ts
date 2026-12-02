export type StateAbbreviation = 'TN' | 'KA' | 'TS' | 'KL' | 'AP';
export type RestaurantCuisine = 'North Indian' | 'South Indian' | 'Chinese' | 'Arabian';
export type DeliveryStatus = 'delivering' | 'not-delivering';
export const POPULARITY_SORT_ORDER = ['Popular', 'Regular'] as const;
export type PopularityTier = (typeof POPULARITY_SORT_ORDER)[number];
export type DietaryClass = 'vegetarian' | 'non-vegetarian';
export type MenuAvailability = 'available' | 'unavailable';

export interface CatalogLocation {
  id: string;
  city: string;
  stateAbbreviation: StateAbbreviation;
}

export interface CatalogMenuItem {
  id: string;
  name: string;
  description: string;
  /** Integer Indian rupees; kept positive and within JavaScript's safe integer range. */
  priceInr: number;
  dietaryClass: DietaryClass;
  popularityTier: PopularityTier;
  availability: MenuAvailability;
  /** Optional relative local image path; the UI falls back if it is missing or fails to load. */
  imageRef?: string;
}

export interface CatalogMenuSet {
  id: string;
  menuItemIds: string[];
}

export interface CatalogRestaurant {
  id: string;
  locationId: string;
  name: string;
  description: string;
  cuisine: RestaurantCuisine;
  deliveryStatus: DeliveryStatus;
  popularityTier: PopularityTier;
  menuSetId: string;
  /** Optional relative local image path; the UI falls back if it is missing or fails to load. */
  imageRef?: string;
}

export interface Catalog {
  version: 1;
  locations: CatalogLocation[];
  restaurants: CatalogRestaurant[];
  menuItems: CatalogMenuItem[];
  menuSets: CatalogMenuSet[];
}

export interface CatalogValidationError {
  code: 'invalid-catalog';
  message: string;
  path: string;
}

export type CatalogValidationResult =
  | { success: true; value: Catalog }
  | { success: false; error: CatalogValidationError };
