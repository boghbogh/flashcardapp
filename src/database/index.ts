import {
  collection,
  doc,
  getDocs,
  getDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  writeBatch,
  Timestamp,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import type { 
  Deck, 
  CardWithSRS, 
  CreateDeckInput, 
  CreateCardInput, 
  UpdateCardInput,
  DeckStats,
  StudySession
} from '../types';

// Collection names
const COLLECTIONS = {
  DECKS: 'decks',
  CARDS: 'cards',
  SESSIONS: 'sessions',
};

let isInitialized = false;

// ============ INITIALIZATION ============

export async function initDatabase(): Promise<void> {
  if (isInitialized) return;
  
  // Check if default deck exists
  const decksRef = collection(db, COLLECTIONS.DECKS);
  const decksSnapshot = await getDocs(decksRef);
  
  if (decksSnapshot.empty) {
    await createDefaultDeck();
  }
  
  isInitialized = true;
}

async function createDefaultDeck(): Promise<void> {
  const now = Date.now();
  
  // Create default deck
  const deckRef = await addDoc(collection(db, COLLECTIONS.DECKS), {
    name: 'Chinese Basics',
    description: 'Essential Chinese vocabulary for beginners',
    createdAt: now,
    updatedAt: now,
  });
  
  // Add sample card
  await addDoc(collection(db, COLLECTIONS.CARDS), {
    deckId: deckRef.id,
    externalId: 'sample-1',
    front: 'I',
    back: 'wǒ',
    kanji: '我',
    notes: 'First person singular pronoun. Tone: 3rd tone (falling-rising).',
    tags: JSON.stringify(['Pronoun', 'Basic']),
    easeFactor: 2.5,
    interval: 0,
    repetitions: 0,
    nextReview: now,
    lastReview: null,
    createdAt: now,
    updatedAt: now,
  });
}

// ============ DECK OPERATIONS ============

export async function createDeck(input: CreateDeckInput): Promise<Deck> {
  const now = Date.now();
  
  const docRef = await addDoc(collection(db, COLLECTIONS.DECKS), {
    name: input.name,
    description: input.description || '',
    createdAt: now,
    updatedAt: now,
  });
  
  return {
    id: docRef.id as any,
    name: input.name,
    description: input.description || '',
    createdAt: now,
    updatedAt: now,
  };
}

export async function getAllDecks(): Promise<Deck[]> {
  const decksRef = collection(db, COLLECTIONS.DECKS);
  const q = query(decksRef, orderBy('updatedAt', 'desc'));
  const snapshot = await getDocs(q);
  
  return snapshot.docs.map(doc => ({
    id: doc.id as any,
    ...doc.data(),
  } as Deck));
}

export async function getDeck(id: number | string): Promise<Deck | null> {
  const docRef = doc(db, COLLECTIONS.DECKS, String(id));
  const docSnap = await getDoc(docRef);
  
  if (!docSnap.exists()) return null;
  
  return {
    id: docSnap.id as any,
    ...docSnap.data(),
  } as Deck;
}

export async function updateDeck(id: number | string, input: Partial<CreateDeckInput>): Promise<void> {
  const docRef = doc(db, COLLECTIONS.DECKS, String(id));
  const updates: any = { updatedAt: Date.now() };
  
  if (input.name !== undefined) updates.name = input.name;
  if (input.description !== undefined) updates.description = input.description;
  
  await updateDoc(docRef, updates);
}

export async function deleteDeck(id: number | string): Promise<void> {
  // Delete all cards in the deck first
  const cardsRef = collection(db, COLLECTIONS.CARDS);
  const q = query(cardsRef, where('deckId', '==', String(id)));
  const snapshot = await getDocs(q);
  
  const batch = writeBatch(db);
  snapshot.docs.forEach(doc => batch.delete(doc.ref));
  await batch.commit();
  
  // Delete the deck
  await deleteDoc(doc(db, COLLECTIONS.DECKS, String(id)));
}

export async function getDeckStats(deckId: number | string): Promise<DeckStats> {
  const now = Date.now();
  const cardsRef = collection(db, COLLECTIONS.CARDS);
  const q = query(cardsRef, where('deckId', '==', String(deckId)));
  const snapshot = await getDocs(q);
  
  const cards = snapshot.docs.map(doc => doc.data());
  
  return {
    totalCards: cards.length,
    dueToday: cards.filter(c => c.nextReview <= now).length,
    learned: cards.filter(c => c.repetitions > 0).length,
    newCards: cards.filter(c => c.repetitions === 0).length,
  };
}

// ============ CARD OPERATIONS ============

export async function createCard(input: CreateCardInput): Promise<CardWithSRS> {
  const now = Date.now();
  const tags = JSON.stringify(input.tags || []);
  
  const cardData = {
    deckId: String(input.deckId),
    externalId: input.externalId || null,
    front: input.front,
    back: input.back,
    kanji: input.kanji || '',
    notes: input.notes || '',
    tags: tags,
    easeFactor: 2.5,
    interval: 0,
    repetitions: 0,
    nextReview: now,
    lastReview: null,
    createdAt: now,
    updatedAt: now,
  };
  
  const docRef = await addDoc(collection(db, COLLECTIONS.CARDS), cardData);
  
  return {
    id: docRef.id as any,
    ...cardData,
    deckId: input.deckId,
  } as CardWithSRS;
}

export async function getCardsForDeck(deckId: number | string): Promise<CardWithSRS[]> {
  const cardsRef = collection(db, COLLECTIONS.CARDS);
  const q = query(
    cardsRef, 
    where('deckId', '==', String(deckId)),
    orderBy('createdAt', 'desc')
  );
  const snapshot = await getDocs(q);
  
  return snapshot.docs.map(doc => ({
    id: doc.id as any,
    ...doc.data(),
    deckId: deckId,
  } as CardWithSRS));
}

export async function getCard(id: number | string): Promise<CardWithSRS | null> {
  const docRef = doc(db, COLLECTIONS.CARDS, String(id));
  const docSnap = await getDoc(docRef);
  
  if (!docSnap.exists()) return null;
  
  const data = docSnap.data();
  return {
    id: docSnap.id as any,
    ...data,
  } as CardWithSRS;
}

export async function updateCard(id: number | string, input: UpdateCardInput): Promise<void> {
  const docRef = doc(db, COLLECTIONS.CARDS, String(id));
  const updates: any = { updatedAt: Date.now() };
  
  if (input.front !== undefined) updates.front = input.front;
  if (input.back !== undefined) updates.back = input.back;
  if (input.kanji !== undefined) updates.kanji = input.kanji;
  if (input.notes !== undefined) updates.notes = input.notes;
  if (input.tags !== undefined) updates.tags = JSON.stringify(input.tags);
  
  await updateDoc(docRef, updates);
}

export async function deleteCard(id: number | string): Promise<void> {
  await deleteDoc(doc(db, COLLECTIONS.CARDS, String(id)));
}

export async function getDueCards(deckId: number | string, maxLimit: number = 50): Promise<CardWithSRS[]> {
  const now = Date.now();
  const cardsRef = collection(db, COLLECTIONS.CARDS);
  const q = query(
    cardsRef,
    where('deckId', '==', String(deckId)),
    where('nextReview', '<=', now),
    orderBy('nextReview', 'asc'),
    limit(maxLimit)
  );
  const snapshot = await getDocs(q);
  
  return snapshot.docs.map(doc => ({
    id: doc.id as any,
    ...doc.data(),
    deckId: deckId,
  } as CardWithSRS));
}

export async function updateCardSRS(
  cardId: number | string,
  easeFactor: number,
  interval: number,
  repetitions: number,
  nextReview: number
): Promise<void> {
  const now = Date.now();
  const docRef = doc(db, COLLECTIONS.CARDS, String(cardId));
  
  await updateDoc(docRef, {
    easeFactor,
    interval,
    repetitions,
    nextReview,
    lastReview: now,
    updatedAt: now,
  });
}

export async function bulkImportCards(
  deckId: number | string,
  cards: Array<{ front: string; back: string; kanji?: string; notes?: string; tags?: string[] }>
): Promise<number> {
  const now = Date.now();
  let imported = 0;
  
  // Firestore batch limit is 500, so we process in chunks
  const chunkSize = 450;
  for (let i = 0; i < cards.length; i += chunkSize) {
    const chunk = cards.slice(i, i + chunkSize);
    const batch = writeBatch(db);
    
    for (const card of chunk) {
      const tags = JSON.stringify(card.tags || []);
      const newDocRef = doc(collection(db, COLLECTIONS.CARDS));
      
      batch.set(newDocRef, {
        deckId: String(deckId),
        externalId: null,
        front: card.front,
        back: card.back,
        kanji: card.kanji || '',
        notes: card.notes || '',
        tags: tags,
        easeFactor: 2.5,
        interval: 0,
        repetitions: 0,
        nextReview: now,
        lastReview: null,
        createdAt: now,
        updatedAt: now,
      });
      imported++;
    }
    
    await batch.commit();
  }
  
  return imported;
}

// Get all external IDs for a deck
export async function getExternalIds(deckId: number | string): Promise<Set<string>> {
  const cardsRef = collection(db, COLLECTIONS.CARDS);
  const q = query(cardsRef, where('deckId', '==', String(deckId)));
  const snapshot = await getDocs(q);
  
  const ids = snapshot.docs
    .map(doc => doc.data().externalId)
    .filter(id => id != null);
  
  return new Set(ids);
}

// Smart import that skips existing external IDs
export interface ImportResult {
  imported: number;
  skipped: number;
  skippedIds: string[];
}

export async function smartImportCards(
  deckId: number | string,
  cards: Array<{ externalId: string; front: string; back: string; kanji?: string; notes?: string; tags?: string[] }>
): Promise<ImportResult> {
  const now = Date.now();
  const existingIds = await getExternalIds(deckId);
  
  let imported = 0;
  let skipped = 0;
  const skippedIds: string[] = [];
  
  const newCards = cards.filter(card => {
    if (existingIds.has(card.externalId)) {
      skipped++;
      skippedIds.push(card.externalId);
      return false;
    }
    return true;
  });
  
  // Import in batches
  const chunkSize = 450;
  for (let i = 0; i < newCards.length; i += chunkSize) {
    const chunk = newCards.slice(i, i + chunkSize);
    const batch = writeBatch(db);
    
    for (const card of chunk) {
      const tags = JSON.stringify(card.tags || []);
      const newDocRef = doc(collection(db, COLLECTIONS.CARDS));
      
      batch.set(newDocRef, {
        deckId: String(deckId),
        externalId: card.externalId,
        front: card.front,
        back: card.back,
        kanji: card.kanji || '',
        notes: card.notes || '',
        tags: tags,
        easeFactor: 2.5,
        interval: 0,
        repetitions: 0,
        nextReview: now,
        lastReview: null,
        createdAt: now,
        updatedAt: now,
      });
      imported++;
    }
    
    await batch.commit();
  }
  
  return { imported, skipped, skippedIds };
}

// ============ STUDY SESSION OPERATIONS ============

export async function saveStudySession(session: Omit<StudySession, 'id'>): Promise<StudySession> {
  const docRef = await addDoc(collection(db, COLLECTIONS.SESSIONS), {
    deckId: String(session.deckId),
    deckName: session.deckName || '',
    cardsStudied: session.cardsStudied,
    cardsCorrect: session.cardsCorrect,
    startTime: session.startTime,
    endTime: session.endTime,
    duration: session.duration,
  });
  
  return {
    id: docRef.id as any,
    ...session,
  };
}

export async function getStudySessions(maxLimit: number = 20): Promise<StudySession[]> {
  const sessionsRef = collection(db, COLLECTIONS.SESSIONS);
  const q = query(sessionsRef, orderBy('startTime', 'desc'), limit(maxLimit));
  const snapshot = await getDocs(q);
  
  return snapshot.docs.map(doc => ({
    id: doc.id as any,
    ...doc.data(),
  } as StudySession));
}

export async function getSessionsForDeck(deckId: number | string, maxLimit: number = 20): Promise<StudySession[]> {
  const sessionsRef = collection(db, COLLECTIONS.SESSIONS);
  const q = query(
    sessionsRef,
    where('deckId', '==', String(deckId)),
    orderBy('startTime', 'desc'),
    limit(maxLimit)
  );
  const snapshot = await getDocs(q);
  
  return snapshot.docs.map(doc => ({
    id: doc.id as any,
    ...doc.data(),
  } as StudySession));
}
