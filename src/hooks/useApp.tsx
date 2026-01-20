import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { initDatabase, getAllDecks, getDeckStats } from '../database';
import type { Deck, DeckStats } from '../types';

interface AppContextType {
  isReady: boolean;
  decks: Deck[];
  deckStats: Map<number, DeckStats>;
  refreshDecks: () => Promise<void>;
  refreshDeckStats: (deckId: number) => Promise<void>;
}

const AppContext = createContext<AppContextType | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [isReady, setIsReady] = useState(false);
  const [decks, setDecks] = useState<Deck[]>([]);
  const [deckStats, setDeckStats] = useState<Map<number, DeckStats>>(new Map());

  useEffect(() => {
    async function init() {
      await initDatabase();
      await loadDecks();
      setIsReady(true);
    }
    init();
  }, []);

  const loadDecks = async () => {
    const allDecks = await getAllDecks();
    setDecks(allDecks);
    
    // Load stats for all decks
    const stats = new Map<number, DeckStats>();
    for (const deck of allDecks) {
      stats.set(deck.id, await getDeckStats(deck.id));
    }
    setDeckStats(stats);
  };

  const refreshDecks = useCallback(async () => {
    await loadDecks();
  }, []);

  const refreshDeckStats = useCallback(async (deckId: number) => {
    const stats = await getDeckStats(deckId);
    setDeckStats(prev => new Map(prev).set(deckId, stats));
  }, []);

  return (
    <AppContext.Provider value={{ isReady, decks, deckStats, refreshDecks, refreshDeckStats }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within AppProvider');
  }
  return context;
}
