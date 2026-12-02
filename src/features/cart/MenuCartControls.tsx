import {
  addAvailableOffering,
  decreaseCartLine,
  increaseCartLine,
  removeCartLine,
  scheduleUnavailableOffering,
  MAX_CART_QUANTITY,
} from '../../domain/cart';
import type { CartResult } from '../../domain/cart';
import type { Catalog, CatalogMenuItem } from '../../domain/catalog';
import type { CartLine } from '../../state/sessionStore';

export const TOMORROW_SCHEDULE_LABEL = 'Available tomorrow';

type MenuCartControlsProps = {
  catalog: Catalog;
  cart: CartLine[];
  item: CatalogMenuItem;
  restaurantId: string;
  restaurantName: string;
  onCartOperation: (result: CartResult<CartLine[]>) => void;
};

export function MenuCartControls({
  catalog,
  cart,
  item,
  restaurantId,
  restaurantName,
  onCartOperation,
}: MenuCartControlsProps) {
  const line = cart.find(
    (candidate) =>
      candidate.restaurantId === restaurantId && candidate.offeringId === item.id,
  );

  if (!line) {
    const schedule = item.availability === 'unavailable';
    return (
      <button
        className="button-primary menu-cart-add"
        type="button"
        aria-label={
          schedule
            ? `Schedule for tomorrow: ${item.name} from ${restaurantName}`
            : `Add to cart: ${item.name} from ${restaurantName}`
        }
        onClick={() =>
          onCartOperation(
            schedule
              ? scheduleUnavailableOffering(
                  cart,
                  restaurantId,
                  item.id,
                  TOMORROW_SCHEDULE_LABEL,
                  catalog,
                )
              : addAvailableOffering(cart, restaurantId, item.id, catalog),
          )
        }
      >
        {schedule ? 'Schedule for tomorrow' : 'Add to cart'}
      </button>
    );
  }

  return (
    <div
      className="menu-cart-controls"
      role="group"
      aria-label={`Quantity controls for ${item.name}`}
    >
      <button
        className="button-secondary"
        type="button"
        aria-label={`Decrease ${item.name} from ${restaurantName}`}
        onClick={() =>
          onCartOperation(decreaseCartLine(cart, restaurantId, item.id, catalog))
        }
      >
        −
      </button>
      <span className="cart-quantity" aria-live="polite">
        Quantity: {line.quantity}
      </span>
      <button
        className="button-secondary"
        type="button"
        aria-label={`Increase ${item.name} from ${restaurantName}`}
        title={
          line.quantity >= MAX_CART_QUANTITY
            ? `Maximum quantity is ${MAX_CART_QUANTITY}`
            : undefined
        }
        disabled={line.quantity >= MAX_CART_QUANTITY}
        onClick={() =>
          onCartOperation(increaseCartLine(cart, restaurantId, item.id, catalog))
        }
      >
        +
      </button>
      <button
        className="button-secondary menu-cart-remove"
        type="button"
        aria-label={`Remove ${item.name} from ${restaurantName}`}
        onClick={() =>
          onCartOperation(removeCartLine(cart, restaurantId, item.id))
        }
      >
        Remove
      </button>
    </div>
  );
}
