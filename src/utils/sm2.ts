/**
 * SM-2 Spaced Repetition Algorithm Implementation
 * 
 * Based on the SuperMemo SM-2 algorithm by Piotr Wozniak.
 * This is the same algorithm used by Anki.
 * 
 * Key concepts:
 * - Ease Factor (EF): Multiplier for interval calculation (1.3 to 2.5)
 * - Interval: Days until next review
 * - Repetitions: Count of successful consecutive reviews
 * 
 * Quality ratings:
 * 0 - Complete failure (Again)
 * 1 - Hard recall
 * 2 - Good recall
 * 3 - Easy/Perfect recall
 */

import { Rating, CardWithSRS } from '../types';
import { updateCardSRS } from '../database';

// Constants
const MIN_EASE_FACTOR = 1.3;
const DEFAULT_EASE_FACTOR = 2.5;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

// Initial intervals for first reviews (in days)
const INITIAL_INTERVALS = {
  [Rating.Again]: 0, // Review immediately (in same session or 10 min)
  [Rating.Hard]: 1,  // Review tomorrow
  [Rating.Good]: 1,  // Review tomorrow
  [Rating.Easy]: 4,  // Review in 4 days
};

export interface SM2Result {
  easeFactor: number;
  interval: number;
  repetitions: number;
  nextReview: number;
}

/**
 * Calculate the new SRS values based on the rating
 */
export function calculateSM2(
  rating: Rating,
  currentEaseFactor: number,
  currentInterval: number,
  currentRepetitions: number
): SM2Result {
  let newEaseFactor = currentEaseFactor;
  let newInterval: number;
  let newRepetitions: number;

  // Calculate new ease factor using SM-2 formula
  // EF' = EF + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))
  // Where q is the quality of response (0-5 in original, we map 0-3 to 0-5)
  const quality = mapRatingToQuality(rating);
  newEaseFactor = currentEaseFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));
  
  // Ensure ease factor stays within bounds
  newEaseFactor = Math.max(MIN_EASE_FACTOR, newEaseFactor);

  if (rating === Rating.Again) {
    // Failed: reset repetitions, short interval
    newRepetitions = 0;
    newInterval = 0; // Will show again this session or in 10 minutes
  } else {
    // Successful recall
    newRepetitions = currentRepetitions + 1;
    
    if (currentRepetitions === 0) {
      // First successful review
      newInterval = INITIAL_INTERVALS[rating];
    } else if (currentRepetitions === 1) {
      // Second successful review
      newInterval = rating === Rating.Easy ? 4 : 6;
    } else {
      // Subsequent reviews: multiply previous interval by ease factor
      newInterval = Math.round(currentInterval * newEaseFactor);
      
      // Apply modifiers based on rating
      if (rating === Rating.Hard) {
        newInterval = Math.round(newInterval * 0.8); // 80% of calculated
      } else if (rating === Rating.Easy) {
        newInterval = Math.round(newInterval * 1.3); // 130% of calculated
      }
    }
  }

  // Calculate next review timestamp
  const nextReview = Date.now() + (newInterval * MS_PER_DAY);

  return {
    easeFactor: Math.round(newEaseFactor * 100) / 100, // Round to 2 decimals
    interval: newInterval,
    repetitions: newRepetitions,
    nextReview,
  };
}

/**
 * Map our 0-3 rating to SM-2's 0-5 quality scale
 */
function mapRatingToQuality(rating: Rating): number {
  switch (rating) {
    case Rating.Again: return 0;
    case Rating.Hard: return 2;
    case Rating.Good: return 4;
    case Rating.Easy: return 5;
    default: return 3;
  }
}

/**
 * Process a card review and update the database
 */
export async function processReview(card: CardWithSRS, rating: Rating): Promise<SM2Result> {
  const result = calculateSM2(
    rating,
    card.easeFactor,
    card.interval,
    card.repetitions
  );

  await updateCardSRS(
    card.id,
    result.easeFactor,
    result.interval,
    result.repetitions,
    result.nextReview
  );

  return result;
}

/**
 * Get human-readable interval description
 */
export function formatInterval(interval: number): string {
  if (interval === 0) {
    return 'Now';
  } else if (interval === 1) {
    return '1 day';
  } else if (interval < 30) {
    return `${interval} days`;
  } else if (interval < 365) {
    const months = Math.round(interval / 30);
    return months === 1 ? '1 month' : `${months} months`;
  } else {
    const years = Math.round(interval / 365 * 10) / 10;
    return years === 1 ? '1 year' : `${years} years`;
  }
}

/**
 * Preview what the next interval would be for each rating
 */
export function previewNextIntervals(card: CardWithSRS): Record<Rating, string> {
  return {
    [Rating.Again]: formatInterval(calculateSM2(Rating.Again, card.easeFactor, card.interval, card.repetitions).interval),
    [Rating.Hard]: formatInterval(calculateSM2(Rating.Hard, card.easeFactor, card.interval, card.repetitions).interval),
    [Rating.Good]: formatInterval(calculateSM2(Rating.Good, card.easeFactor, card.interval, card.repetitions).interval),
    [Rating.Easy]: formatInterval(calculateSM2(Rating.Easy, card.easeFactor, card.interval, card.repetitions).interval),
  };
}
