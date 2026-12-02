import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { prepareCheckout, type CheckoutCommandValue } from '../../domain/checkout';
import type { AppStateOwner, CanonicalAppState } from '../../state/appStateOwner';
import type { SessionOrder } from '../../state/sessionStore';
import { formatPaiseAsInrWithPaise } from '../../shared/formatPaiseAsInr';
import { StatusPanel } from '../../components/StatusPanel';

type SimulatedPaymentOutcome = 'success' | 'failure';

type CheckoutPanelProps = {
  owner: AppStateOwner;
  onBack: () => void;
};

function reviewStateKey(state: CanonicalAppState): string {
  return JSON.stringify({
    selectedCity: state.profile?.selectedCity ?? null,
    activeCity: state.activeCity,
    cart: state.cart,
    catalog: state.catalog,
    catalogError: state.catalogError,
  });
}

function isCheckoutCommandValue(value: unknown): value is CheckoutCommandValue {
  return (
    typeof value === 'object' &&
    value !== null &&
    'kind' in value &&
    (value.kind === 'payment-failure' ||
      value.kind === 'checkout-success' ||
      value.kind === 'checkout-error')
  );
}

export function CheckoutPanel({ owner, onBack }: CheckoutPanelProps) {
  const [canonicalState, setCanonicalState] = useState(() => owner.getState());
  const [outcome, setOutcome] = useState<SimulatedPaymentOutcome | ''>('');
  const [formError, setFormError] = useState<string | null>(null);
  const [paymentFailure, setPaymentFailure] = useState<string | null>(null);
  const [reviewNotice, setReviewNotice] = useState<string | null>(null);
  const [persistenceNotice, setPersistenceNotice] = useState<string | null>(null);
  const [completedOrder, setCompletedOrder] = useState<SessionOrder | null>(null);
  const latestRenderedReviewKey = useRef(reviewStateKey(owner.getState()));

  useEffect(
    () =>
      owner.subscribe((nextState) => {
        const nextKey = reviewStateKey(nextState);
        if (nextKey !== latestRenderedReviewKey.current) {
          latestRenderedReviewKey.current = nextKey;
          setOutcome('');
          setReviewNotice(
            'Checkout details changed. Review the updated items and charges before choosing an outcome again.',
          );
        }
        setCanonicalState(nextState);
      }),
    [owner],
  );

  const reviewResult =
    canonicalState.catalog && canonicalState.activeCity
      ? prepareCheckout(
          canonicalState.cart,
          canonicalState.catalog,
          canonicalState.activeCity,
        )
      : null;

  const houseOrBuilding =
    canonicalState.checkoutAddressDraft?.houseOrBuilding ?? '';
  const streetOrLocality =
    canonicalState.checkoutAddressDraft?.streetOrLocality ?? '';

  function updateAddressDraft(
    field: keyof NonNullable<CanonicalAppState['checkoutAddressDraft']>,
    value: string,
  ) {
    const currentDraft = owner.getState().checkoutAddressDraft ?? {
      houseOrBuilding: '',
      streetOrLocality: '',
    };
    owner.setCheckoutAddressDraft({
      ...currentDraft,
      [field]: value,
    });
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setPaymentFailure(null);
    setPersistenceNotice(null);

    const latestState = owner.getState();
    if (reviewStateKey(latestState) !== reviewStateKey(canonicalState)) {
      latestRenderedReviewKey.current = reviewStateKey(latestState);
      setCanonicalState(latestState);
      setOutcome('');
      setReviewNotice(
        'Checkout details changed. Review the updated items and charges before choosing an outcome again.',
      );
      return;
    }

    const latestDraft = latestState.checkoutAddressDraft;
    if (JSON.stringify(latestDraft) !== JSON.stringify(canonicalState.checkoutAddressDraft)) {
      setCanonicalState(latestState);
      setOutcome('');
      setReviewNotice(
        'Checkout address details changed. Review them before choosing an outcome again.',
      );
      return;
    }

    if (!houseOrBuilding.trim() || !streetOrLocality.trim()) {
      setFormError('Enter fictional house/building and street/locality values to continue.');
      return;
    }
    if (!outcome) {
      setFormError('Choose simulated Success or Failure to continue.');
      return;
    }

    const commitResult = owner.commitCheckout({
      kind: 'checkout',
      outcome,
    });
    if (!commitResult.accepted) {
      setFormError(commitResult.message ?? 'Checkout could not be completed. Please review and try again.');
      return;
    }
    if (!isCheckoutCommandValue(commitResult.value)) {
      setFormError('Checkout could not be completed. Please review and try again.');
      return;
    }

    switch (commitResult.value.kind) {
      case 'checkout-error':
        setFormError(commitResult.value.message);
        return;
      case 'payment-failure':
        setPaymentFailure(commitResult.value.message);
        return;
      case 'checkout-success':
        setPersistenceNotice(
          commitResult.persistence.cart === 'memory-only' ||
            commitResult.persistence.orders === 'memory-only'
            ? 'Session storage is unavailable. Your demo order and cart changes will last only while this page remains open.'
            : null,
        );
        setCompletedOrder(commitResult.value.order);
        return;
    }
  }

  const unavailableMessage = !canonicalState.profile
    ? 'Choose a sample city before checking out.'
    : canonicalState.catalogError?.message ??
      'The sample catalog or active city is unavailable.';

  return (
    <section
      id="checkout"
      className="checkout-panel"
      aria-labelledby="checkout-title"
    >
      <header className="cart-panel-heading checkout-heading">
        <div>
          <p className="eyebrow">Simulated checkout</p>
          <h2 id="checkout-title">Review your order</h2>
        </div>
        <button className="button-secondary" type="button" onClick={onBack}>
          Back to cart
        </button>
      </header>

      {reviewNotice ? (
        <p className="session-notice" role="status">
          {reviewNotice}
        </p>
      ) : null}
      {completedOrder ? (
        <div className="checkout-confirmation" role="status">
          <h3>Simulated order confirmed</h3>
          <p>Demo order {completedOrder.orderId} was saved for this session.</p>
          <p>Ordered items were removed from the cart. Blocked items remain there.</p>
        </div>
      ) : !reviewResult || !reviewResult.success ? (
        <StatusPanel
          kind="error"
          title="Checkout is unavailable"
          message={reviewResult ? reviewResult.error.message : unavailableMessage}
        />
      ) : (
        <>
          <section className="checkout-review" aria-labelledby="checkout-items-title">
            <h3 id="checkout-items-title">Eligible items</h3>
            {reviewResult.value.summary.eligibleGroups.map((group) => (
              <section
                className="checkout-review-group"
                key={group.restaurantId}
                aria-label={`Eligible items from ${group.restaurantName}`}
              >
                <h4>{group.restaurantName}</h4>
                <ul>
                  {group.lines.map(({ line, offering, lineSubtotalPaise }) => (
                    <li key={`${line.restaurantId}:${line.offeringId}`}>
                      <div>
                        <strong>{offering.name}</strong>
                        <span> · Quantity {line.quantity}</span>
                      </div>
                      <span>{formatPaiseAsInrWithPaise(lineSubtotalPaise)}</span>
                      {line.scheduledFor ? (
                        <p className="cart-schedule-note">
                          Scheduled for {line.scheduledFor} (display only; no fulfillment is arranged).
                        </p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </section>
            ))}

            {reviewResult.value.summary.blockedLines.length > 0 ? (
              <p className="cart-blocked-message">
                Items outside the active city, not currently orderable, or from non-delivering restaurants are excluded from this order and will remain in your cart.
              </p>
            ) : null}

            <dl className="checkout-pricing" aria-label="Checkout charges">
              <div>
                <dt>Item subtotal</dt>
                <dd>{formatPaiseAsInrWithPaise(reviewResult.value.pricing.subtotalPaise)}</dd>
              </div>
              <div>
                <dt>Delivery fee (1%)</dt>
                <dd>{formatPaiseAsInrWithPaise(reviewResult.value.pricing.deliveryFeePaise)}</dd>
              </div>
              <div>
                <dt>Tax (2.5%)</dt>
                <dd>{formatPaiseAsInrWithPaise(reviewResult.value.pricing.taxPaise)}</dd>
              </div>
              <div className="checkout-final-total">
                <dt>Final total</dt>
                <dd>{formatPaiseAsInrWithPaise(reviewResult.value.pricing.totalPaise)}</dd>
              </div>
            </dl>
            <p className="field-help">No tips or other charges are included.</p>
          </section>

          <p className="session-notice">
            Fictional demo address only. Do not enter a real address. The address is saved only with a successful session order and is never transmitted.
          </p>
          <p className="checkout-city">
            Selected sample city: {canonicalState.activeCity}
          </p>

          {paymentFailure ? (
            <p className="field-error" role="alert">
              {paymentFailure}
            </p>
          ) : null}
          {formError ? (
            <p className="field-error" role="alert">
              {formError}
            </p>
          ) : null}
          {persistenceNotice ? (
            <p className="session-notice" role="status">
              {persistenceNotice}
            </p>
          ) : null}
          <form className="checkout-form" noValidate onSubmit={handleSubmit}>
            <div className="checkout-address-fields">
              <div>
                <label className="field-label" htmlFor="fictional-house-building">
                  Fictional house/building
                </label>
                <input
                  id="fictional-house-building"
                  className="text-input"
                  name="fictional-house-building"
                  type="text"
                  autoComplete="off"
                  required
                  value={houseOrBuilding}
                  aria-invalid={formError && !houseOrBuilding.trim() ? true : undefined}
                  onChange={(event) =>
                    updateAddressDraft('houseOrBuilding', event.currentTarget.value)
                  }
                />
              </div>
              <div>
                <label className="field-label" htmlFor="fictional-street-locality">
                  Fictional street/locality
                </label>
                <input
                  id="fictional-street-locality"
                  className="text-input"
                  name="fictional-street-locality"
                  type="text"
                  autoComplete="off"
                  required
                  value={streetOrLocality}
                  aria-invalid={formError && !streetOrLocality.trim() ? true : undefined}
                  onChange={(event) =>
                    updateAddressDraft('streetOrLocality', event.currentTarget.value)
                  }
                />
              </div>
            </div>

            <fieldset className="checkout-outcomes">
              <legend className="field-label">Simulated payment outcome</legend>
              <p className="field-help">
                Choose a demo outcome. No payment information is requested or processed.
              </p>
              <label className="checkout-outcome-option">
                <input
                  type="radio"
                  name="simulated-outcome"
                  value="success"
                  checked={outcome === 'success'}
                  onChange={() => setOutcome('success')}
                />
                Success
              </label>
              <label className="checkout-outcome-option">
                <input
                  type="radio"
                  name="simulated-outcome"
                  value="failure"
                  checked={outcome === 'failure'}
                  onChange={() => setOutcome('failure')}
                />
                Failure
              </label>
            </fieldset>

            <div className="checkout-actions">
              <button className="button-primary" type="submit">
                Submit simulated outcome
              </button>
            </div>
          </form>
        </>
      )}
    </section>
  );
}
