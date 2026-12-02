import { useState } from 'react';
import type { FormEvent } from 'react';
import { shareWithFallback } from '../../domain/sharing';
import type { ShareCapabilities } from '../../domain/sharing';
import type { CatalogMenuItem, CatalogRestaurant } from '../../domain/catalog';
import type { ItemLikeState } from '../../state/sessionStore';
import type { SessionEngagement } from './useSessionEngagement';

function getBrowserShareCapabilities(): ShareCapabilities {
  if (typeof navigator === 'undefined') {
    return {};
  }
  const capabilities: ShareCapabilities = {};
  if (typeof navigator.share === 'function') {
    capabilities.share = (payload) => navigator.share(payload);
  }
  try {
    const clipboard = navigator.clipboard;
    if (typeof clipboard?.writeText === 'function') {
      capabilities.copyText = (text) => clipboard.writeText(text);
    }
  } catch {
    return capabilities;
  }
  return capabilities;
}

function ShareButton({
  title,
  text,
}: {
  title: string;
  text: string;
}) {
  const [message, setMessage] = useState<{ kind: 'status' | 'error'; text: string } | null>(
    null,
  );
  const [pending, setPending] = useState(false);

  async function handleShare() {
    setPending(true);
    const result = await shareWithFallback(
      {
        title,
        text,
        url: typeof window === 'undefined' ? '' : window.location.href,
      },
      getBrowserShareCapabilities(),
    );
    setMessage({
      kind: result.success ? 'status' : 'error',
      text: result.message,
    });
    setPending(false);
  }

  return (
    <div className="share-control">
      <button
        className="button-secondary"
        type="button"
        onClick={handleShare}
        disabled={pending}
      >
        {pending ? 'Preparing share…' : `Share ${title}`}
      </button>
      {message ? (
        <p
          className={message.kind === 'error' ? 'field-error' : 'engagement-feedback'}
          role={message.kind === 'error' ? 'alert' : 'status'}
        >
          {message.text}
        </p>
      ) : null}
    </div>
  );
}

function isRating(value: string): value is '1' | '2' | '3' | '4' | '5' {
  return value === '1' || value === '2' || value === '3' || value === '4' || value === '5';
}

function ItemEngagement({
  item,
  engagement,
}: {
  item: CatalogMenuItem;
  engagement: SessionEngagement;
}) {
  const currentLike = engagement.likes[item.id];
  const savedFeedback = engagement.feedbackByItem[item.id];
  const [rating, setRating] = useState(savedFeedback ? String(savedFeedback.rating) : '');
  const [comment, setComment] = useState(savedFeedback?.comment ?? '');
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isRating(rating)) {
      setError('Choose a rating from 1 to 5 stars.');
      return;
    }
    setError(null);
    engagement.saveFeedback(item.id, {
      rating: Number(rating),
      ...(comment.length > 0 ? { comment } : {}),
    });
  }

  function setReaction(state: ItemLikeState) {
    engagement.setLike(item.id, state);
  }

  return (
    <div
      className="engagement-controls"
      role="group"
      aria-label={`Feedback for ${item.name}`}
    >
      <div className="engagement-reactions" role="group" aria-label={`Reaction for ${item.name}`}>
        <button
          className="button-secondary"
          type="button"
          aria-pressed={currentLike === 'liked'}
          onClick={() => setReaction('liked')}
        >
          Like
        </button>
        <button
          className="button-secondary"
          type="button"
          aria-pressed={currentLike === 'disliked'}
          onClick={() => setReaction('disliked')}
        >
          Dislike
        </button>
        <button
          className="button-secondary"
          type="button"
          aria-pressed={currentLike === 'cleared'}
          onClick={() => setReaction('cleared')}
        >
          Clear reaction
        </button>
      </div>
      <details className="engagement-feedback-details">
        <summary>Rate or leave feedback for {item.name}</summary>
        <p className="field-help">Fictional feedback only; it stays in this browser session.</p>
        <form className="engagement-form" noValidate onSubmit={handleSubmit}>
          <fieldset>
            <legend>Rating (required)</legend>
            <div className="engagement-ratings">
              {[1, 2, 3, 4, 5].map((value) => (
                <label key={value}>
                  <input
                    type="radio"
                    name={`rating-${item.id}`}
                    value={value}
                    required
                    checked={rating === String(value)}
                    onChange={(event) => {
                      setRating(event.currentTarget.value);
                      setError(null);
                    }}
                  />
                  <span>{value} {value === 1 ? 'star' : 'stars'}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <label className="field-label" htmlFor={`comment-${item.id}`}>
            Optional comment
          </label>
          <textarea
            id={`comment-${item.id}`}
            className="text-input engagement-comment"
            value={comment}
            autoComplete="off"
            onChange={(event) => setComment(event.currentTarget.value)}
          />
          {error ? (
            <p className="field-error" role="alert">
              {error}
            </p>
          ) : null}
          <button className="button-secondary" type="submit">
            Save feedback for {item.name}
          </button>
        </form>
      </details>
      {savedFeedback ? (
        <p className="engagement-saved-feedback">
          Saved rating: {savedFeedback.rating} of 5 stars
          {savedFeedback.comment !== undefined ? ` · ${savedFeedback.comment}` : ''}
        </p>
      ) : null}
    </div>
  );
}

export function MenuItemEngagement({
  item,
  engagement,
}: {
  item: CatalogMenuItem;
  engagement: SessionEngagement;
}) {
  return (
    <div className="menu-item-engagement">
      <ItemEngagement item={item} engagement={engagement} />
      <ShareButton
        title={item.name}
        text={`MealMap fictional menu item: ${item.name}. ${item.description}`}
      />
    </div>
  );
}

export function RestaurantShareButton({ restaurant }: { restaurant: CatalogRestaurant }) {
  return (
    <ShareButton
      title={restaurant.name}
      text={`MealMap fictional restaurant: ${restaurant.name}. ${restaurant.description}`}
    />
  );
}
