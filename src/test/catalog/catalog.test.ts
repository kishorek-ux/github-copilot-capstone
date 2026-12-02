import { describe, expect, it } from 'vitest';
import catalogData from '../../data/catalog.json';
import { loadLocalCatalog, validateCatalog } from '../../domain/catalog';
import { resolveCatalogImage } from '../../domain/catalog/catalogImages';
import { POPULARITY_SORT_ORDER, type Catalog } from '../../domain/catalog';

const expectedLocations = [
  ['Chennai', 'TN'],
  ['Bengaluru', 'KA'],
  ['Hyderabad', 'TS'],
  ['Kochi', 'KL'],
  ['Thiruvananthapuram', 'KL'],
  ['Coimbatore', 'TN'],
  ['Madurai', 'TN'],
  ['Mysuru', 'KA'],
  ['Visakhapatnam', 'AP'],
  ['Vijayawada', 'AP'],
] as const;

const expectedRestaurants = [
  ['Amma Kitchen', 'Idli House', 'Dosa Corner', 'Andhra Ruchulu', 'Tiffin Town', 'Udupi Treats', 'Madras Meals', 'Sambar Spot', 'Filter Coffee House', 'Banana Leaf'],
  ['Ruchi Tiffins', 'Annam Kitchen', 'South Feast', 'Chutney House', 'Masala Dosa Hub', 'Telugu Thali', 'Pongal Point', 'Spice Route', 'Chennai Cafe', 'Ooru Kitchen'],
  ['Rayalaseema Ruchulu', 'Mysore Meals', 'Kerala Kitchen', 'Tamil Taste', 'Coastal Flavours', 'Andhra Aroma', 'Tiffin Express', 'Ghee Roast Cafe', 'Millet Meals', 'Hot Idli'],
  ['Village Kitchen', 'Namma Ooru', 'Karnataka Cafe', 'Spicy Chettinad', 'Royal Andhra', 'Curry Leaves', 'Swaad South', 'Tasty Tiffins', 'Rice & Spice', 'Breakfast Bay'],
  ['Pesarattu Point', 'Rasam Restaurant', 'Avakaya Kitchen', 'Biryani Brothers', 'Chicken Curry House', 'Royal Biryani', 'Pepper Chicken Hub', 'Gongura Kitchen', 'Puliogare Point', 'Spicy Village'],
  ['Spice Leaf', 'Royal Dosa', 'South Spice', 'Curry Pot', 'Rice Bowl', 'Masala Street', 'Andhra Kitchen', 'Coconut Cafe', 'Ruchi Restaurant', 'Spice Garden'],
  ['Tasty Thali', 'Village Meals', 'Nellore Spice', 'Tirupati Tiffins', 'Coastal Kitchen', 'Royal Rasoi', 'Food Junction', 'Curry House', 'Spicy Andhra', 'Idli Junction'],
  ['Dosa Express', 'Village Spice', 'Annam Cafe', 'Sambar House', 'Food Street', 'Southern Bites', 'Curry Corner', 'Spice Bowl', 'Traditional Taste', 'Nellore Kitchen'],
  ['Madurai Meals', 'Guntur Spice', 'Kurnool Kitchen', 'Kanchi Kitchen', 'Temple Town Tiffins', 'Udupi Palace', 'Coconut Leaf', 'South Village', 'Spice Square', 'Ragi House'],
  ['Ghee Pot', 'Masala Meals', 'Traditional Kitchen', 'Tasty Andhra', 'Sambar Junction', 'Ooru Tiffins', 'South Indian Cafe', 'Annam Bhojanam', 'Ruchi Palace', 'Ruchi Suchi'],
] as const;

const expectedMenu = [
  'Masala Dosa',
  'Plain Dosa',
  'Idli',
  'Medu Vada',
  'Pesarattu',
  'Pongal',
  'Upma',
  'Sambar Rice',
  'Curd Rice',
  'Chicken Biryani',
  'Chicken Curry',
  'Paneer Butter Masala',
  'Veg Thali',
  'Filter Coffee',
  'Gulab Jamun',
] as const;

const expectedMenuImages = [
  'src/resources/Crispy Masala Dosa Thali.png',
  'src/resources/Golden Dosa with Chutneys and Sambar.png',
  'src/resources/South Indian Idli Platter Trio.png',
  'src/resources/Golden Medu Vadas with Chutneys and Sambar.png',
  'src/resources/Crispy Pesarattu with South Indian Chutneys.png',
  'src/resources/South Indian Ven Pongal Feast.png',
  'src/resources/South Indian Upma Feast.png',
  'src/resources/Vibrant South Indian Sambar Rice Thali.png',
  'src/resources/Colorful Curd Rice with Pickle.png',
  'src/resources/Golden Chicken Biryani Feast.png',
  'src/resources/Aromatic Chicken Curry with Cilantro.png',
  'src/resources/Creamy Paneer Butter Masala Feast.png',
  'src/resources/Vibrant Indian Vegetarian Thali Feast.png',
  'src/resources/Frothy South Indian Filter Coffee.png',
  'src/resources/Glossy Gulab Jamun with Pistachios.png',
] as const;

const restaurantImage = 'src/resources/Vibrant Indian-Inspired Feast Spread.png';

function getCatalog(): Catalog {
  const result = validateCatalog(catalogData);
  if (!result.success) {
    throw new Error(`${result.error.path}: ${result.error.message}`);
  }
  return result.value;
}

function mutableCatalog(): Record<string, unknown> {
  return JSON.parse(JSON.stringify(catalogData)) as Record<string, unknown>;
}

describe('local fictional catalog', () => {
  it('validates and exposes the bundled local JSON catalog', () => {
    const result = loadLocalCatalog();

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.value.version).toBe(1);
    }
  });

  it('contains exactly the approved locations, state abbreviations, and restaurant assignments', () => {
    const catalog = getCatalog();

    expect(catalog.locations.map(({ city, stateAbbreviation }) => [city, stateAbbreviation])).toEqual(
      expectedLocations,
    );
    expect(catalog.restaurants).toHaveLength(100);
    expect(new Set(catalog.restaurants.map(({ name }) => name)).size).toBe(100);

    catalog.locations.forEach((location, index) => {
      const restaurants = catalog.restaurants.filter(
        (restaurant) => restaurant.locationId === location.id,
      );
      expect(restaurants).toHaveLength(10);
      expect(new Set(restaurants.map(({ name }) => name)).size).toBe(10);
      expect(restaurants.map(({ name }) => name)).toEqual(expectedRestaurants[index]);
    });
  });

  it('uses the exact shared menu for every restaurant with stable item references', () => {
    const catalog = getCatalog();
    const menuSet = catalog.menuSets[0];
    const menuById = new Map(catalog.menuItems.map((item) => [item.id, item]));

    expect(catalog.menuItems.map(({ name }) => name)).toEqual(expectedMenu);
    expect(menuSet.menuItemIds).toHaveLength(15);
    expect(menuSet.menuItemIds.map((id) => menuById.get(id)?.name)).toEqual(expectedMenu);
    expect(catalog.restaurants).toHaveLength(100);
    for (const restaurant of catalog.restaurants) {
      expect(restaurant.menuSetId).toBe(menuSet.id);
      expect(menuSet.menuItemIds).toHaveLength(15);
      expect(new Set(menuSet.menuItemIds).size).toBe(15);
    }
  });

  it('has complete fictional descriptions, safe INR prices, and the required sample-data mixes', () => {
    const catalog = getCatalog();
    const cuisines = new Set(catalog.restaurants.map(({ cuisine }) => cuisine));
    const deliveryStatuses = new Set(catalog.restaurants.map(({ deliveryStatus }) => deliveryStatus));
    const restaurantTiers = new Set(catalog.restaurants.map(({ popularityTier }) => popularityTier));
    const diets = new Set(catalog.menuItems.map(({ dietaryClass }) => dietaryClass));
    const availability = new Set(catalog.menuItems.map(({ availability: state }) => state));
    const menuTiers = new Set(catalog.menuItems.map(({ popularityTier }) => popularityTier));

    expect(cuisines).toEqual(new Set(['North Indian', 'South Indian', 'Chinese', 'Arabian']));
    expect(deliveryStatuses).toEqual(new Set(['delivering', 'not-delivering']));
    expect(restaurantTiers).toEqual(new Set(['Popular', 'Regular']));
    expect(diets).toEqual(new Set(['vegetarian', 'non-vegetarian']));
    expect(availability).toEqual(new Set(['available', 'unavailable']));
    expect(menuTiers).toEqual(new Set(['Popular', 'Regular']));
    expect(POPULARITY_SORT_ORDER).toEqual(['Popular', 'Regular']);
    expect(
      catalog.restaurants.every(
        ({ description }) => typeof description === 'string' && description.trim().length > 0,
      ),
    ).toBe(true);
    expect(
      catalog.menuItems.every(
        ({ description, priceInr }) =>
          description.trim().length > 0 &&
          Number.isSafeInteger(priceInr) &&
          priceInr > 0,
      ),
    ).toBe(true);
    expect(catalog.menuItems.map(({ imageRef }) => imageRef)).toEqual(expectedMenuImages);
    expect(catalog.restaurants.map(({ imageRef }) => imageRef)).toEqual(
      Array.from({ length: 100 }, () => restaurantImage),
    );
    expect(
      [...catalog.menuItems, ...catalog.restaurants].every(
        ({ imageRef }) => resolveCatalogImage(imageRef) !== undefined,
      ),
    ).toBe(true);
  });

  it('allows omitted image references so the UI can show its fallback', () => {
    const catalogWithoutOneImage = mutableCatalog();
    const firstItem = (catalogWithoutOneImage.menuItems as Array<Record<string, unknown>>)[0];
    delete firstItem.imageRef;
    const firstRestaurant = (catalogWithoutOneImage.restaurants as Array<Record<string, unknown>>)[0];
    delete firstRestaurant.imageRef;

    expect(validateCatalog(catalogWithoutOneImage).success).toBe(true);
  });

  it('returns recoverable errors for malformed records and incompatible references', () => {
    expect(validateCatalog(null).success).toBe(false);

    const incompatibleVersion = mutableCatalog();
    incompatibleVersion.version = 2;
    expect(validateCatalog(incompatibleVersion)).toMatchObject({
      success: false,
      error: { code: 'invalid-catalog', path: 'version' },
    });

    const missingDescription = mutableCatalog();
    const firstItem = (missingDescription.menuItems as Array<Record<string, unknown>>)[0];
    delete firstItem.description;
    expect(validateCatalog(missingDescription)).toMatchObject({
      success: false,
      error: { code: 'invalid-catalog', path: 'menuItems[0]' },
    });

    const unsafePrice = mutableCatalog();
    const unsafeItem = (unsafePrice.menuItems as Array<Record<string, unknown>>)[0];
    unsafeItem.priceInr = Number.MAX_SAFE_INTEGER + 1;
    expect(validateCatalog(unsafePrice)).toMatchObject({
      success: false,
      error: { code: 'invalid-catalog', path: 'menuItems[0].priceInr' },
    });

    const badLocationReference = mutableCatalog();
    const firstRestaurant = (badLocationReference.restaurants as Array<Record<string, unknown>>)[0];
    firstRestaurant.locationId = 'unknown-location';
    expect(validateCatalog(badLocationReference)).toMatchObject({
      success: false,
      error: { code: 'invalid-catalog', path: 'restaurants[0].locationId' },
    });

    const badMenuReference = mutableCatalog();
    const restaurantWithUnknownMenu = (badMenuReference.restaurants as Array<Record<string, unknown>>)[0];
    restaurantWithUnknownMenu.menuSetId = 'missing-menu-set';
    expect(validateCatalog(badMenuReference)).toMatchObject({
      success: false,
      error: { code: 'invalid-catalog', path: 'restaurants[0].menuSetId' },
    });

    const invalidCuisine = mutableCatalog();
    const restaurantWithInvalidCuisine = (invalidCuisine.restaurants as Array<Record<string, unknown>>)[0];
    restaurantWithInvalidCuisine.cuisine = 'Unsupported cuisine';
    expect(validateCatalog(invalidCuisine)).toMatchObject({
      success: false,
      error: { code: 'invalid-catalog', path: 'restaurants[0].cuisine' },
    });

    const externalImage = mutableCatalog();
    const itemWithExternalImage = (externalImage.menuItems as Array<Record<string, unknown>>)[0];
    itemWithExternalImage.imageRef = 'https://example.invalid/menu-item.png';
    expect(validateCatalog(externalImage)).toMatchObject({
      success: false,
      error: { code: 'invalid-catalog', path: 'menuItems[0].imageRef' },
    });

    const badMenuItemReference = mutableCatalog();
    const sharedMenu = (badMenuItemReference.menuSets as Array<Record<string, unknown>>)[0];
    (sharedMenu.menuItemIds as string[])[0] = 'missing-menu-item';
    expect(validateCatalog(badMenuItemReference)).toMatchObject({
      success: false,
      error: { code: 'invalid-catalog', path: 'menuSets[0].menuItemIds' },
    });
  });

});
