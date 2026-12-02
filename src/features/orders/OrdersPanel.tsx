import { useState } from 'react';
import { StatusPanel } from '../../components/StatusPanel';
import type { Catalog } from '../../domain/catalog';
import type { ReorderCommandValue, ReorderPlan } from '../../domain/orders';
import type {
  AppStateOwner,
} from '../../state/appStateOwner';
import { formatPaiseAsInrWithPaise } from '../../shared/formatPaiseAsInr';
import type { CartLine, RecoveryNotice, SessionOrder } from '../../state/sessionStore';
import { sessionStore } from '../../state/sessionStore';
import type { CartFeedback } from '../cart/useSessionCart';

type OrdersPanelProps = {
  catalog: Catalog;
  owner: AppStateOwner;
  feedback: CartFeedback | null;
  onBackToBrowse: () => void;
};

type ReorderState = {
  orderId: string;
  plan: ReorderPlan;
};

function isReorderCommandValue(value: unknown): value is ReorderCommandValue {
  return (
    typeof value === 'object' &&
    value !== null &&
    'kind' in value &&
    (value.kind === 'reorder-success' || value.kind === 'reorder-error')
  );
}

function getOrdersRecoveryMessage(notice: RecoveryNotice | null): string | null {
  switch (notice) {
    case 'malformed':
    case 'incompatible-version':
      return 'Saved order history could not be read, so this session starts a new order history.';
    case 'storage-unavailable':
      return 'Session storage is unavailable. Order history will last only while this page remains open.';
    case 'missing':
    case 'invalid-write':
    case null:
      return null;
  }
}

function getLineNames(
  line: CartLine,
  catalog: Catalog,
): { restaurantName: string; itemName: string } {
  return {
    restaurantName:
      catalog.restaurants.find((restaurant) => restaurant.id === line.restaurantId)?.name ??
      line.restaurantId,
    itemName:
      catalog.menuItems.find((item) => item.id === line.offeringId)?.name ??
      line.offeringId,
  };
}

function OrderCard({
  order,
  catalog,
  onReorder,
  reorderState,
}: {
  order: SessionOrder;
  catalog: Catalog;
  onReorder: () => void;
  reorderState: ReorderState | null;
}) {
  const isActiveReorder = reorderState?.orderId === order.orderId;

  return (
    <article className="order-card" aria-labelledby={`order-title-${order.orderId}`}>
      <header className="order-card-heading">
        <div>
          <p className="eyebrow">Simulated demo order</p>
          <h3 id={`order-title-${order.orderId}`}>Order {order.orderId}</h3>
          <p>Created: {order.createdAt}</p>
        </div>
        <button className="button-secondary" type="button" onClick={onReorder}>
          Reorder items from {order.orderId}
        </button>
      </header>

      <ul className="order-lines">
        {order.lines.map((line, index) => {
          const names = getLineNames(line, catalog);
          return (
            <li key={`${line.restaurantId}:${line.offeringId}:${index}`}>
              <span>
                {line.quantity} × {names.itemName} from {names.restaurantName}
              </span>
              {line.scheduledFor ? (
                <span className="cart-schedule-note">
                  Scheduled label: {line.scheduledFor} (display only).
                </span>
              ) : null}
            </li>
          );
        })}
      </ul>

      <dl className="order-totals">
        <div>
          <dt>Item subtotal</dt>
          <dd>{formatPaiseAsInrWithPaise(order.subtotalPaise)}</dd>
        </div>
        <div>
          <dt>Delivery fee</dt>
          <dd>{formatPaiseAsInrWithPaise(order.deliveryFeePaise)}</dd>
        </div>
        <div>
          <dt>Tax</dt>
          <dd>{formatPaiseAsInrWithPaise(order.taxPaise)}</dd>
        </div>
        <div>
          <dt>Final total</dt>
          <dd>{formatPaiseAsInrWithPaise(order.totalPaise)}</dd>
        </div>
      </dl>

      {isActiveReorder && reorderState ? (
        <section
          className="reorder-results"
          aria-label={`Reorder results for ${order.orderId}`}
        >
          <h4>Reorder results</h4>
          {reorderState.plan.added.length > 0 ? (
            <div>
              <h5>Added to your cart</h5>
              <ul>
                {reorderState.plan.added.map((item, index) => (
                  <li key={`${item.line.restaurantId}:${item.line.offeringId}:${index}`}>
                    {item.line.quantity} × {item.itemName} from {item.restaurantName}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {reorderState.plan.reduced.length > 0 ? (
            <div>
              <h5>Reduced to fit the cart quantity limit</h5>
              <ul>
                {reorderState.plan.reduced.map((item, index) => (
                  <li key={`${item.line.restaurantId}:${item.line.offeringId}:${index}`}>
                    {item.itemName} from {item.restaurantName}: added {item.addedQuantity} of{' '}
                    {item.line.quantity}; {item.omittedQuantity} saved unit
                    {item.omittedQuantity === 1 ? '' : 's'} omitted.
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {reorderState.plan.skipped.length > 0 ? (
            <div>
              <h5>Skipped items</h5>
              <ul>
                {reorderState.plan.skipped.map((item, index) => (
                  <li key={`${item.line.restaurantId}:${item.line.offeringId}:${index}`}>
                    {item.line.quantity} × {item.itemName} from {item.restaurantName}:{' '}
                    {item.reason}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {reorderState.plan.added.length === 0 &&
          reorderState.plan.reduced.length === 0 &&
          reorderState.plan.skipped.length === 0 ? (
            <p role="status">This order has no saved items to reorder.</p>
          ) : null}
          <p>No order was placed; review your cart before checkout.</p>
        </section>
      ) : null}
    </article>
  );
}

export function OrdersPanel({
  catalog,
  owner,
  feedback,
  onBackToBrowse,
}: OrdersPanelProps) {
  const ordersResult = sessionStore.read('orders');
  const orders = [...ordersResult.value].reverse();
  const recoveryMessage = getOrdersRecoveryMessage(ordersResult.notice);
  const [reorderState, setReorderState] = useState<ReorderState | null>(null);
  const [reorderFeedback, setReorderFeedback] = useState<CartFeedback | null>(null);

  function handleReorder(orderId: string) {
    const result = owner.commitReorder({ kind: 'reorder', orderId });
    if (!result.accepted) {
      setReorderFeedback({
        kind: 'error',
        message: result.message ?? 'Reorder could not be completed. Review your current state and try again.',
      });
      setReorderState(null);
      return;
    }
    if (!isReorderCommandValue(result.value)) {
      setReorderFeedback({
        kind: 'error',
        message: 'Reorder could not be completed. Review your current state and try again.',
      });
      setReorderState(null);
      return;
    }
    if (result.value.kind === 'reorder-error') {
      setReorderFeedback({ kind: 'error', message: result.value.message });
      setReorderState(null);
      return;
    }

    setReorderFeedback({ kind: 'status', message: result.value.message });
    setReorderState({
      orderId: result.value.orderId,
      plan: result.value.plan,
    });
  }

  return (
    <section id="orders" className="orders-panel" aria-labelledby="orders-title">
      <header className="orders-panel-heading">
        <div>
          <p className="eyebrow">Session-only order history</p>
          <h2 id="orders-title">Your demo orders</h2>
        </div>
        <a className="button-secondary" href="#overview" onClick={onBackToBrowse}>
          Back to browsing
        </a>
      </header>

      <p className="session-notice" role="status">
        Orders are stored only for this browser session and are cleared when the session ends.
      </p>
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
      {reorderFeedback ? (
        <p
          className={reorderFeedback.kind === 'error' ? 'field-error' : 'cart-feedback'}
          role={reorderFeedback.kind === 'error' ? 'alert' : 'status'}
        >
          {reorderFeedback.message}
        </p>
      ) : null}

      {orders.length === 0 ? (
        <StatusPanel
          kind="empty"
          title="No demo orders yet"
          message="Completed simulated orders from this browser session will appear here."
        />
      ) : (
        <div className="orders-list">
          {orders.map((order) => (
            <OrderCard
              key={order.orderId}
              order={order}
              catalog={catalog}
              onReorder={() => handleReorder(order.orderId)}
              reorderState={reorderState}
            />
          ))}
        </div>
      )}
    </section>
  );
}
