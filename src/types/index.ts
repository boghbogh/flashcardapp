// Core data types for the flashcard app

export interface Deck {
  id: string | number;
  name: string;
  description: string;
  createdAt: number;
  updatedAt: number;
}

export interface Card {
  id: string | number;
  deckId: string | number;
  externalId: string | null; // ID from Excel to prevent duplicates
  front: string; // English
  back: string; // Pinyin
  kanji: string; // Chinese characters
  notes: string;
  tags: string; // JSON array stored as string
  createdAt: number;
  updatedAt: number;
}

export interface CardWithSRS extends Card {
  // SM-2 algorithm fields
  easeFactor: number; // Default 2.5, range 1.3-2.5
  interval: number; // Days until next review
  repetitions: number; // Number of successful reviews in a row
  nextReview: number; // Timestamp of next review date
  lastReview: number | null; // Timestamp of last review
}

// SM-2 Rating values
export enum Rating {
  Again = 0, // Complete failure, reset
  Hard = 1, // Significant difficulty
  Good = 2, // Correct with some hesitation
  Easy = 3, // Perfect recall
}

// Study session types
export interface StudySession {
  id: string | number;
  deckId: string | number;
  deckName?: string;
  cardsStudied: number;
  cardsCorrect: number;
  startTime: number;
  endTime: number;
  duration: number; // in seconds
}

export interface DeckStats {
  totalCards: number;
  dueToday: number;
  learned: number;
  newCards: number;
}

// Form types for creating/editing
export interface CreateDeckInput {
  name: string;
  description?: string;
}

export interface CreateCardInput {
  deckId: string | number;
  front: string; // English
  back: string; // Pinyin
  kanji?: string; // Chinese characters
  notes?: string;
  tags?: string[];
  externalId?: string; // ID from Excel
}

export interface UpdateCardInput {
  front?: string;
  back?: string;
  kanji?: string;
  notes?: string;
  tags?: string[];
}
