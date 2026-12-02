import { useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode, RefObject } from 'react';
import { CatalogImage } from '../../components/CatalogImage';
import { StatusPanel } from '../../components/StatusPanel';
import { filterAndSortMenuItems, filterAndSortRestaurants } from '../../domain/catalog';
import type { CartResult } from '../../domain/cart';
import type {
  Catalog,
  CatalogMenuItem,
  CatalogRestaurant,
  DietaryClass,
  MenuSortOrder,
  PopularityOrder,
} from '../../domain/catalog';
import type { CartLine } from '../../state/sessionStore';
import type { AppStateOwner } from '../../state/appStateOwner';
import { CartPanel } from '../cart/CartPanel';
import { MenuCartControls } from '../cart/MenuCartControls';
import { useSessionCart } from '../cart/useSessionCart';
import { CheckoutPanel } from '../checkout/CheckoutPanel';
import { MenuItemEngagement, RestaurantShareButton } from '../engagement/EngagementControls';
import { useSessionEngagement } from '../engagement/useSessionEngagement';
import type { SessionEngagement } from '../engagement/useSessionEngagement';
import { OrdersPanel } from '../orders/OrdersPanel';
import { ProfileEditor } from '../profile/ProfileEditor';
import { useRestaurantFavorites } from './useRestaurantFavorites';

type DiscoveryScreenProps = { owner: AppStateOwner };

type MenuItemCardProps = {
  item: CatalogMenuItem;
  engagement: SessionEngagement;
  actions?: ReactNode;
};

const INITIAL_RESTAURANT_ORDER: PopularityOrder = 'popular-first';
const INITIAL_MENU_ORDER: MenuSortOrder = 'popular-first';

function isDietaryClass(value: string): value is DietaryClass {
  return value === 'vegetarian' || value === 'non-vegetarian';
}

function MenuSortControl({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: MenuSortOrder;
  onChange: (value: MenuSortOrder) => void;
}) {
  return (
    <div>
      <label className="field-label" htmlFor={id}>{label}</label>
      <select
        id={id}
        value={value}
        onChange={(event) => {
          const next = event.currentTarget.value;
          if (
            next === 'popular-first' ||
            next === 'regular-first' ||
            next === 'price-low-to-high' ||
            next === 'price-high-to-low'
          ) {
            onChange(next);
          }
        }}
      >
        <option value="popular-first">Popularity: Popular first</option>
        <option value="regular-first">Popularity: Regular first</option>
        <option value="price-low-to-high">Price: Low to high</option>
        <option value="price-high-to-low">Price: High to low</option>
      </select>
    </div>
  );
}

function MenuItemCard({ item, engagement, actions }: MenuItemCardProps) {
  return (
    <article className="menu-item-card" aria-label={`Menu item: ${item.name}`}>
      <p className="result-kind">Menu item</p>
      <CatalogImage
        className="menu-item-image"
        imageRef={item.imageRef}
        alt={item.name}
      />
      <h3>{item.name}</h3>
      <p className="catalog-description">{item.description}</p>
      <dl className="catalog-attributes">
        <div>
          <dt>Price</dt>
          <dd>₹{item.priceInr}</dd>
        </div>
        <div>
          <dt>Diet</dt>
          <dd>{item.dietaryClass === 'vegetarian' ? 'Vegetarian' : 'Non-vegetarian'}</dd>
        </div>
        <div>
          <dt>Popularity</dt>
          <dd>{item.popularityTier}</dd>
        </div>
        <div>
          <dt>Availability</dt>
          <dd>
            {item.availability === 'available'
              ? 'Available to order'
              : 'Available to order tomorrow'}
          </dd>
        </div>
      </dl>
      <MenuItemEngagement item={item} engagement={engagement} />
      {actions ? <div className="menu-item-actions">{actions}</div> : null}
    </article>
  );
}

type RestaurantCardProps = {
  restaurant: CatalogRestaurant;
  favorited: boolean;
  onToggleFavorite: () => void;
  onViewMenu: () => void;
  viewMenuButtonRef: (button: HTMLButtonElement | null) => void;
};

function RestaurantCard({
  restaurant,
  favorited,
  onToggleFavorite,
  onViewMenu,
  viewMenuButtonRef,
}: RestaurantCardProps) {
  return (
    <article
      className="restaurant-card"
      aria-label={`Restaurant: ${restaurant.name}`}
    >
      <p className="result-kind">Restaurant</p>
      <CatalogImage
        className="restaurant-card-image"
        imageRef={restaurant.imageRef}
        alt=""
        decorative
      />
      <h3>{restaurant.name}</h3>
      <p className="catalog-description">{restaurant.description}</p>
      <button
        className="button-secondary"
        type="button"
        aria-pressed={favorited}
        onClick={onToggleFavorite}
      >
        Favorite {restaurant.name}
      </button>
      <p>{favorited ? 'Favorited' : 'Not favorited'}</p>
      <RestaurantShareButton restaurant={restaurant} />
      <dl className="catalog-attributes">
        <div>
          <dt>Cuisine</dt>
          <dd>{restaurant.cuisine}</dd>
        </div>
        <div>
          <dt>Delivery</dt>
          <dd>
            {restaurant.deliveryStatus === 'delivering'
              ? 'Delivering now'
              : 'Not delivering right now'}
          </dd>
        </div>
        <div>
          <dt>Popularity</dt>
          <dd>{restaurant.popularityTier}</dd>
        </div>
      </dl>
      <button
        className="button-secondary menu-toggle"
        type="button"
        ref={viewMenuButtonRef}
        onClick={onViewMenu}
      >
        View menu for {restaurant.name}
      </button>
    </article>
  );
}

type RestaurantDetailProps = {
  restaurant: CatalogRestaurant;
  menuItems: CatalogMenuItem[];
  catalog: Catalog;
  cart: CartLine[];
  engagement: SessionEngagement;
  menuOrder: MenuSortOrder;
  onMenuOrderChange: (value: MenuSortOrder) => void;
  onBack: () => void;
  headingRef: RefObject<HTMLHeadingElement | null>;
  onCartOperation: (result: CartResult<CartLine[]>) => void;
};

function RestaurantDetail({
  restaurant,
  menuItems,
  catalog,
  cart,
  engagement,
  menuOrder,
  onMenuOrderChange,
  onBack,
  headingRef,
  onCartOperation,
}: RestaurantDetailProps) {
  const menuId = `restaurant-menu-${restaurant.id}`;

  return (
    <section className="restaurant-detail" aria-label={`Restaurant details for ${restaurant.name}`}>
      <button className="button-secondary detail-back" type="button" onClick={onBack}>
        Back to restaurants
      </button>
      <div className="restaurant-detail-summary">
        <CatalogImage
          className="restaurant-card-image"
          imageRef={restaurant.imageRef}
          alt=""
          decorative
        />
        <div className="restaurant-detail-information">
          <p className="result-kind">Restaurant</p>
          <h2
            id={`restaurant-detail-title-${restaurant.id}`}
            ref={headingRef}
            tabIndex={-1}
          >
            {restaurant.name}
          </h2>
          <MenuSortControl
            id={`${menuId}-sort`}
            label={`Sort menu for ${restaurant.name}`}
            value={menuOrder}
            onChange={onMenuOrderChange}
          />
          <p className="catalog-description">{restaurant.description}</p>
          <RestaurantShareButton restaurant={restaurant} />
          <dl className="catalog-attributes">
            <div>
              <dt>Cuisine</dt>
              <dd>{restaurant.cuisine}</dd>
            </div>
            <div>
              <dt>Delivery</dt>
              <dd>
                {restaurant.deliveryStatus === 'delivering'
                  ? 'Delivering now'
                  : 'Not delivering right now'}
              </dd>
            </div>
            <div>
              <dt>Popularity</dt>
              <dd>{restaurant.popularityTier}</dd>
            </div>
          </dl>
        </div>
      </div>
      <section className="restaurant-detail-menu" aria-label={`Menu for ${restaurant.name}`}>
        <h3>Menu for {restaurant.name}</h3>
        {restaurant.deliveryStatus === 'delivering' ? null : (
          <p className="restaurant-menu-delivery-status">Not delivering right now</p>
        )}
        {menuItems.length > 0 ? (
          <div className="menu-item-grid restaurant-menu-grid">
            {menuItems.map((item) => (
              <MenuItemCard
                key={item.id}
                item={item}
                engagement={engagement}
                actions={
                  <MenuCartControls
                    catalog={catalog}
                    cart={cart}
                    item={item}
                    restaurantId={restaurant.id}
                    restaurantName={restaurant.name}
                    onCartOperation={onCartOperation}
                  />
                }
              />
            ))}
          </div>
        ) : (
          <StatusPanel
            kind="empty"
            title="No menu items match"
            message="Try a different search or dietary filter."
          />
        )}
      </section>
    </section>
  );
}

export function DiscoveryScreen({ owner: stateOwner }: DiscoveryScreenProps) {
  const [canonicalState, setCanonicalState] = useState(() => stateOwner.getState());
  const catalog = canonicalState.catalog;
  const city = canonicalState.activeCity;
  const profile = canonicalState.profile;
  const {
    cart,
    recoveryMessage,
    feedback,
    applyCartOperation,
  } = useSessionCart(stateOwner);
  const engagement = useSessionEngagement();
  const favorites = useRestaurantFavorites(catalog);
  const [activePanel, setActivePanel] = useState<'cart' | 'checkout' | 'orders'>('cart');
  const [query, setQuery] = useState('');
  const [dietaryFilter, setDietaryFilter] = useState<'all' | DietaryClass>('all');
  const [restaurantOrder, setRestaurantOrder] = useState<PopularityOrder>(
    INITIAL_RESTAURANT_ORDER,
  );
  const [menuOrder, setMenuOrder] = useState<MenuSortOrder>(INITIAL_MENU_ORDER);
  const [selectedRestaurantId, setSelectedRestaurantId] = useState<string | null>(null);
  const [selectionError, setSelectionError] = useState<string | null>(null);
  const [editingProfile, setEditingProfile] = useState(false);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const restaurantListHeadingRef = useRef<HTMLHeadingElement>(null);
  const detailHeadingRef = useRef<HTMLHeadingElement>(null);
  const previousCityRef = useRef(city);
  const originatingRestaurantIdRef = useRef<string | null>(null);
  const pendingReturnFocusRef = useRef(false);
  const pendingListFocusRef = useRef(false);
  const viewMenuButtonRefs = useRef(new Map<string, HTMLButtonElement>());

  useEffect(
    () => stateOwner.subscribe(setCanonicalState),
    [stateOwner],
  );

  const location = catalog?.locations.find((entry) => entry.city === city);
  const restaurantsInLocation = useMemo(
    () =>
      catalog && location
        ? catalog.restaurants.filter((restaurant) => restaurant.locationId === location.id)
        : [],
    [catalog, location],
  );
  const restaurantMatches = useMemo(
    () => filterAndSortRestaurants(restaurantsInLocation, query, restaurantOrder),
    [restaurantsInLocation, query, restaurantOrder],
  );
  const menuMatches = useMemo(
    () => filterAndSortMenuItems(catalog?.menuItems ?? [], query, dietaryFilter, menuOrder),
    [catalog, query, dietaryFilter, menuOrder],
  );
  const detailRestaurant = restaurantsInLocation.find(
    (restaurant) => restaurant.id === selectedRestaurantId,
  );
  const showingDetail = selectedRestaurantId !== null && detailRestaurant !== undefined;
  const noSearchMatches =
    query.trim().length > 0 &&
    restaurantMatches.length === 0 &&
    menuMatches.length === 0;
  const cartQuantity = cart.reduce((total, line) => total + line.quantity, 0);

  useEffect(() => {
    titleRef.current?.focus();
  }, []);

  useEffect(() => {
    const cityChanged = previousCityRef.current !== city;
    previousCityRef.current = city;

    if (selectedRestaurantId === null) {
      return;
    }

    if (cityChanged) {
      setSelectedRestaurantId(null);
      setSelectionError(null);
      originatingRestaurantIdRef.current = null;
      pendingReturnFocusRef.current = false;
      pendingListFocusRef.current = true;
      return;
    }

    if (!detailRestaurant) {
      setSelectedRestaurantId(null);
      setSelectionError('The selected restaurant is no longer available in this location. Choose another restaurant from the list.');
      originatingRestaurantIdRef.current = null;
      pendingReturnFocusRef.current = false;
      pendingListFocusRef.current = true;
    }
  }, [city, detailRestaurant, selectedRestaurantId]);

  useEffect(() => {
    if (showingDetail) {
      detailHeadingRef.current?.focus();
      return;
    }

    if (pendingListFocusRef.current && restaurantListHeadingRef.current) {
      restaurantListHeadingRef.current.focus();
      pendingListFocusRef.current = false;
      return;
    }

    if (pendingReturnFocusRef.current) {
      const originatingRestaurantId = originatingRestaurantIdRef.current;
      const originatingButton = originatingRestaurantId
        ? viewMenuButtonRefs.current.get(originatingRestaurantId)
        : undefined;
      (originatingButton?.isConnected ? originatingButton : restaurantListHeadingRef.current)?.focus();
      originatingRestaurantIdRef.current = null;
      pendingReturnFocusRef.current = false;
    }
  }, [selectedRestaurantId, showingDetail]);

  if (!catalog || !profile || !city) {
    return (
      <StatusPanel
        kind="error"
        title="Discovery is unavailable"
        message={
          canonicalState.catalogError?.message ??
          'A demo profile and active sample city are required before browsing.'
        }
      />
    );
  }

  if (!location) {
    return (
      <StatusPanel
        kind="error"
        title="Selected location is unavailable"
        message={`The local catalog has no location named ${city}. Refresh after the catalog issue is corrected.`}
      />
    );
  }

  function handleDietaryFilterChange(value: string) {
    if (value === 'all' || isDietaryClass(value)) {
      setDietaryFilter(value);
    }
  }

  return (
    <div className="discovery-page">
      <section
        id="overview"
        className="discovery-content"
        aria-labelledby="discovery-title"
      >
        <header className="discovery-heading">
          <div>
            <p className="eyebrow">
              Welcome, {profile.displayName} · Explore {location.city}, {location.stateAbbreviation}
            </p>
            <h1 id="discovery-title" ref={titleRef} tabIndex={-1}>
              Restaurants and menus
            </h1>
            <p className="intro-copy">
              Browse fictional restaurants and their shared sample menu in your
              selected location.
            </p>
          </div>
          <div className="discovery-heading-actions">
            <p className="location-pill">Your location: {location.city}</p>
            <button
              className="button-secondary"
              type="button"
              onClick={() => setEditingProfile((current) => !current)}
            >
              {editingProfile ? 'Close profile editor' : 'Edit profile'}
            </button>
            <a
              className="button-secondary cart-jump-link"
              href="#cart"
              onClick={() => setActivePanel('cart')}
              aria-label={`View cart (${cartQuantity} ${cartQuantity === 1 ? 'item' : 'items'})`}
            >
              Cart ({cartQuantity})
            </a>
            <button
              className="button-secondary"
              type="button"
              onClick={() => setActivePanel('orders')}
            >
              Order history
            </button>
          </div>
        </header>
        {editingProfile ? (
          <ProfileEditor
            owner={stateOwner}
            catalog={catalog}
            profile={profile}
            onClose={() => setEditingProfile(false)}
          />
        ) : null}
        {engagement.recoveryMessage ? (
          <p className="session-notice" role="status">
            {engagement.recoveryMessage}
          </p>
        ) : null}
        {favorites.notice ? (
          <p className="session-notice" role="status">
            {favorites.notice}
          </p>
        ) : null}
        {engagement.message ? (
          <p
            className={engagement.message.kind === 'error' ? 'field-error' : 'engagement-feedback'}
            role={engagement.message.kind === 'error' ? 'alert' : 'status'}
          >
            {engagement.message.message}
          </p>
        ) : null}

        <form
          className="discovery-search"
          role="search"
          onSubmit={(event) => event.preventDefault()}
        >
          <label className="field-label" htmlFor="location-search">
            Search restaurants and menu items in {location.city}
          </label>
          <div className="search-controls">
            <input
              id="location-search"
              className="text-input"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.currentTarget.value)}
            />
            <button
              className="button-secondary"
              type="button"
              disabled={!query}
              onClick={() => setQuery('')}
            >
              Clear search
            </button>
          </div>
        </form>

        <div className="discovery-controls">
          <div>
            <label className="field-label" htmlFor="dietary-filter">
              Filter menu items
            </label>
            <select
              id="dietary-filter"
              value={dietaryFilter}
              onChange={(event) => handleDietaryFilterChange(event.currentTarget.value)}
            >
              <option value="all">All dietary preferences</option>
              <option value="vegetarian">Vegetarian</option>
              <option value="non-vegetarian">Non-vegetarian</option>
            </select>
          </div>
          <div>
            <label className="field-label" htmlFor="restaurant-sort">
              Sort restaurants
            </label>
            <select
              id="restaurant-sort"
              value={restaurantOrder}
              onChange={(event) => {
                if (
                  event.currentTarget.value === 'popular-first' ||
                  event.currentTarget.value === 'regular-first'
                ) {
                  setRestaurantOrder(event.currentTarget.value);
                }
              }}
            >
              <option value="popular-first">Popularity: Popular first</option>
              <option value="regular-first">Popularity: Regular first</option>
            </select>
          </div>
          <MenuSortControl
            id="menu-sort"
            label="Sort menu items"
            value={menuOrder}
            onChange={setMenuOrder}
          />
        </div>

        {selectionError ? (
          <StatusPanel
            kind="error"
            title="Selected restaurant is unavailable"
            message={selectionError}
          />
        ) : null}
        {showingDetail && detailRestaurant ? (
          <RestaurantDetail
            restaurant={detailRestaurant}
            menuItems={menuMatches}
            catalog={catalog}
            cart={cart}
            engagement={engagement}
            menuOrder={menuOrder}
            onMenuOrderChange={setMenuOrder}
            headingRef={detailHeadingRef}
            onCartOperation={applyCartOperation}
            onBack={() => {
              pendingReturnFocusRef.current = true;
              setSelectedRestaurantId(null);
              setSelectionError(null);
            }}
          />
        ) : selectedRestaurantId !== null ? null : noSearchMatches ? (
          <div className="discovery-results">
            <section aria-labelledby="restaurant-results-title">
              <div className="results-heading">
                <h2 id="restaurant-results-title" ref={restaurantListHeadingRef} tabIndex={-1}>
                  Restaurants in {location.city}
                </h2>
              </div>
              <StatusPanel
                kind="empty"
                title="No results found"
                message={`No restaurants or menu items in ${location.city} match “${query.trim()}”. Try another search.`}
              />
            </section>
          </div>
        ) : (
          <div className="discovery-results">
            <section aria-labelledby="restaurant-results-title">
              <div className="results-heading">
                <h2 id="restaurant-results-title" ref={restaurantListHeadingRef} tabIndex={-1}>
                  Restaurants in {location.city}
                </h2>
                <p role="status">{restaurantMatches.length} restaurant results</p>
              </div>
              {restaurantMatches.length > 0 ? (
                <div className="restaurant-grid">
                  {restaurantMatches.map((restaurant) => (
                    <RestaurantCard
                      key={restaurant.id}
                      restaurant={restaurant}
                      favorited={favorites.favorites.includes(restaurant.id)}
                      onToggleFavorite={() => favorites.toggle(restaurant.id)}
                      viewMenuButtonRef={(button) => {
                        if (button) viewMenuButtonRefs.current.set(restaurant.id, button);
                        else viewMenuButtonRefs.current.delete(restaurant.id);
                      }}
                      onViewMenu={() => {
                        if (!restaurantsInLocation.some((entry) => entry.id === restaurant.id)) {
                          setSelectionError('The selected restaurant is no longer available in this location. Choose another restaurant from the list.');
                          return;
                        }
                        originatingRestaurantIdRef.current = restaurant.id;
                        setSelectionError(null);
                        setSelectedRestaurantId(restaurant.id);
                      }}
                    />
                  ))}
                </div>
              ) : (
                <StatusPanel
                  kind="empty"
                  title="No matching restaurants"
                  message={`No restaurants in ${location.city} match this search.`}
                />
              )}
            </section>

            <section aria-labelledby="menu-results-title">
              <div className="results-heading">
                <h2 id="menu-results-title">Menu items</h2>
                <p role="status">{menuMatches.length} menu item results</p>
              </div>
              <p className="catalog-description">
                Open a restaurant menu to add its items to your cart.
              </p>
              {menuMatches.length > 0 ? (
                <div className="menu-item-grid">
                  {menuMatches.map((item) => (
                    <MenuItemCard
                      key={item.id}
                      item={item}
                      engagement={engagement}
                    />
                  ))}
                </div>
              ) : (
                <StatusPanel
                  kind="empty"
                  title="No matching menu items"
                  message="Try another search or clear the dietary filter."
                />
              )}
            </section>
          </div>
        )}
      </section>
      {activePanel === 'checkout' ? (
        <CheckoutPanel
          owner={stateOwner}
          onBack={() => setActivePanel('cart')}
        />
      ) : activePanel === 'orders' ? (
        <OrdersPanel
          catalog={catalog}
          owner={stateOwner}
          feedback={feedback}
          onBackToBrowse={() => setActivePanel('cart')}
        />
      ) : (
        <CartPanel
          catalog={catalog}
          cart={cart}
          recoveryMessage={recoveryMessage}
          feedback={feedback}
          onCartOperation={applyCartOperation}
          onCheckout={() => setActivePanel('checkout')}
        />
      )}
    </div>
  );
}
