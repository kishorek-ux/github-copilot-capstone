import {
  selectCartSummary,
  type CartResult,
} from '../../domain/cart';
import type { Catalog } from '../../domain/catalog';
import type { CartLine } from '../../state/sessionStore';
import { StatusPanel } from '../../components/StatusPanel';
import { formatPaiseAsInr } from '../../shared/formatPaiseAsInr';
import { MenuCartControls } from './MenuCartControls';
import type { CartFeedback } from './useSessionCart';

type CartPanelProps = {
  catalog: Catalog;
  cart: CartLine[];
  recoveryMessage: string | null;
  feedback: CartFeedback | null;
  onCartOperation: (result: CartResult<CartLine[]>) => void;
  onCheckout: () => void;
};

export function CartPanel({
  catalog,
  cart,
  recoveryMessage,
  feedback,
  onCartOperation,
  onCheckout,
}: CartPanelProps) {
  const summaryResult = selectCartSummary(cart, catalog);

  return (
    <section id="cart" className="cart-panel" aria-labelledby="cart-title">
      <header className="cart-panel-heading">
        <div>
          <p className="eyebrow">Session-only cart</p>
          <h2 id="cart-title">Your cart</h2>
        </div>
        <a className="button-secondary" href="#overview">
          Back to browsing
        </a>
      </header>

      {recoveryMessage ? (
        <p className="session-notice" role="status">
          {recoveryMessage}
        </p>
      ) : null}
      {feedback ? (
        <p
          className={feedback.kind === 'error' ? 'field-error' : 'cart-feedback'}
          role={feedback.kind === 'error' ? 'alert' : 'status'}
        >
          {feedback.message}
        </p>
      ) : null}

      {!summaryResult.success ? (
        <StatusPanel
          kind="error"
          title="Cart details are unavailable"
          message={summaryResult.error.message}
        />
      ) : summaryResult.value.empty ? (
        <StatusPanel
          kind="empty"
          title="Your cart is empty"
          message={
            <>
              Choose a restaurant and add an item to get started.{' '}
              <a href="#overview">Browse restaurants and menus</a>.
            </>
          }
        />
      ) : (
        <>
          <div className="cart-groups">
            {summaryResult.value.groups.map((group) => (
              <section
                className={`cart-group${group.eligibility === 'blocked' ? ' cart-group--blocked' : ''}`}
                key={group.restaurantId}
                aria-labelledby={`cart-group-${group.restaurantId}`}
              >
                <header className="cart-group-heading">
                  <div>
                    <h3 id={`cart-group-${group.restaurantId}`}>{group.restaurantName}</h3>
                    {group.eligibility === 'blocked' ? (
                      <p className="cart-blocked-message">
                        Not delivering right now. These items cannot be checked out.
                      </p>
                    ) : (
                      <p className="cart-eligible-message">Delivering now</p>
                    )}
                  </div>
                  <p className="cart-group-subtotal">
                    Restaurant subtotal: {formatPaiseAsInr(group.subtotalPaise)}
                  </p>
                </header>

                <div className="cart-lines">
                  {group.lines.map((lineSummary) => {
                    const { line, offering, restaurant } = lineSummary;
                    return (
                      <article
                        className="cart-line"
                        key={`${line.restaurantId}:${line.offeringId}`}
                        aria-label={`${offering.name} from ${restaurant.name}`}
                      >
                        <div className="cart-line-details">
                          <h4>{offering.name}</h4>
                          <p>{formatPaiseAsInr(lineSummary.unitPricePaise)} each</p>
                          <p>Line total: {formatPaiseAsInr(lineSummary.lineSubtotalPaise)}</p>
                          {line.scheduledFor ? (
                            <p className="cart-schedule-note">
                              Scheduled for {line.scheduledFor} (display only; no fulfillment is arranged).
                            </p>
                          ) : null}
                        </div>
                        <MenuCartControls
                          catalog={catalog}
                          cart={cart}
                          item={offering}
                          restaurantId={restaurant.id}
                          restaurantName={restaurant.name}
                          onCartOperation={onCartOperation}
                        />
                      </article>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>

          <div className="cart-totals" role="group" aria-label="Cart totals">
            <p>
              Eligible subtotal: {formatPaiseAsInr(summaryResult.value.eligibleSubtotalPaise)}
            </p>
            {summaryResult.value.blockedSubtotalPaise > 0 ? (
              <p>
                Blocked items (not included in eligible subtotal):{' '}
                {formatPaiseAsInr(summaryResult.value.blockedSubtotalPaise)}
              </p>
            ) : null}
          </div>

          {summaryResult.value.canCheckout ? (
            <div className="cart-checkout-actions">
              <p className="cart-checkout-note" role="status">
                Eligible items can be reviewed and submitted as one simulated demo order.
              </p>
              <button
                className="button-primary"
                type="button"
                onClick={onCheckout}
              >
                Continue to checkout
              </button>
            </div>
          ) : (
            <StatusPanel
              kind="empty"
              title="No eligible items to check out"
              message="All items are from restaurants that are not delivering right now. They remain in your cart and are not included in the eligible subtotal."
            />
          )}
        </>
      )}
    </section>
  );
}
