import { useRef, useState } from 'react';
import type { Catalog } from '../../domain/catalog';
import { sessionStore } from '../../state/sessionStore';
import type { SessionStore } from '../../state/sessionStore';

export function useRestaurantFavorites(catalog: Catalog | null, store: SessionStore = sessionStore) {
  const [initial] = useState(() => store.read('restaurantFavorites'));
  const [favorites, setFavorites] = useState(initial.value);
  const favoritesRef = useRef(initial.value);
  const [notice, setNotice] = useState<string | null>(() => {
    if (initial.notice === 'storage-unavailable') {
      return 'Session storage is unavailable. Favorites last only while this page remains open.';
    }
    if (initial.notice === 'malformed' || initial.notice === 'incompatible-version') {
      return 'Saved favorites could not be read, so favorites have been reset.';
    }
    return null;
  });
  const validIds = new Set(catalog?.restaurants.map((restaurant) => restaurant.id) ?? []);
  const validFavorites = catalog
    ? favorites.filter((id) => validIds.has(id))
    : favorites;
  const hasUnknownFavorites = catalog !== null && validFavorites.length !== favorites.length;

  function toggle(restaurantId: string) {
    if (!catalog || !validIds.has(restaurantId)) {
      setNotice('This restaurant is unavailable, so its favorite state could not be changed.');
      return;
    }
    const current = favoritesRef.current.filter((id) => validIds.has(id));
    const next = current.includes(restaurantId)
      ? current.filter((id) => id !== restaurantId)
      : [...current, restaurantId];
    const result = store.write('restaurantFavorites', next);
    if (!result.accepted) {
      setNotice('Favorite could not be saved. Please try again.');
      return;
    }
    favoritesRef.current = result.value;
    setFavorites(result.value);
    setNotice(
      result.notice === 'storage-unavailable'
        ? 'Session storage is unavailable. Favorites last only while this page remains open.'
        : null,
    );
  }

  return {
    favorites: validFavorites,
    notice: notice ?? (hasUnknownFavorites ? 'Some saved favorites were not found in the catalog.' : null),
    toggle,
  };
}
