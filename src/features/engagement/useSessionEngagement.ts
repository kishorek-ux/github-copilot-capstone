import { useState } from 'react';
import type {
  ItemFeedback,
  ItemFeedbackById,
  ItemLikeState,
  ItemLikes,
  RecoveryNotice,
} from '../../state/sessionStore';
import { sessionStore } from '../../state/sessionStore';

export type EngagementFeedback = {
  kind: 'status' | 'error';
  message: string;
};

function getRecoveryMessage(
  likesNotice: RecoveryNotice | null,
  feedbackNotice: RecoveryNotice | null,
): string | null {
  if (
    likesNotice === 'malformed' ||
    likesNotice === 'incompatible-version' ||
    feedbackNotice === 'malformed' ||
    feedbackNotice === 'incompatible-version'
  ) {
    return 'Saved engagement data could not be read, so this session starts with empty reactions and feedback.';
  }
  if (likesNotice === 'storage-unavailable' || feedbackNotice === 'storage-unavailable') {
    return 'Session storage is unavailable. Reactions and feedback will last only while this page remains open.';
  }
  return null;
}

function getWriteMessage(
  notice: RecoveryNotice | null,
  kind: 'reaction' | 'feedback',
) {
  if (notice === 'storage-unavailable') {
    return `${kind === 'reaction' ? 'Reaction' : 'Feedback'} saved for this page only because session storage is unavailable.`;
  }
  return `${kind === 'reaction' ? 'Reaction' : 'Feedback'} saved for this session.`;
}

export interface SessionEngagement {
  likes: ItemLikes;
  feedbackByItem: ItemFeedbackById;
  recoveryMessage: string | null;
  message: EngagementFeedback | null;
  setLike: (itemId: string, state: ItemLikeState) => void;
  saveFeedback: (itemId: string, feedback: ItemFeedback) => void;
}

export function useSessionEngagement(): SessionEngagement {
  const [engagement, setEngagement] = useState(() => {
    const likesResult = sessionStore.read('likes');
    const feedbackResult = sessionStore.read('feedback');
    return {
      likes: likesResult.value,
      feedbackByItem: feedbackResult.value,
      recoveryMessage: getRecoveryMessage(likesResult.notice, feedbackResult.notice),
    };
  });
  const [message, setMessage] = useState<EngagementFeedback | null>(null);

  function setLike(itemId: string, state: ItemLikeState) {
    const nextLikes = { ...engagement.likes, [itemId]: state };
    const result = sessionStore.write('likes', nextLikes);
    if (!result.accepted) {
      setMessage({ kind: 'error', message: 'Your reaction could not be saved. Please try again.' });
      return;
    }
    setEngagement((current) => ({ ...current, likes: result.value }));
    setMessage({
      kind: 'status',
      message: getWriteMessage(result.notice, 'reaction'),
    });
  }

  function saveFeedback(itemId: string, feedback: ItemFeedback) {
    const nextFeedback = { ...engagement.feedbackByItem, [itemId]: feedback };
    const result = sessionStore.write('feedback', nextFeedback);
    if (!result.accepted) {
      setMessage({ kind: 'error', message: 'Your feedback could not be saved. Please try again.' });
      return;
    }
    setEngagement((current) => ({ ...current, feedbackByItem: result.value }));
    setMessage({
      kind: 'status',
      message: getWriteMessage(result.notice, 'feedback'),
    });
  }

  return {
    ...engagement,
    message,
    setLike,
    saveFeedback,
  };
}
