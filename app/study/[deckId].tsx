import React, { useState, useEffect, useCallback, useRef } from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  StyleSheet,
  SafeAreaView,
  ActivityIndicator,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { getDeck, getDueCards, saveStudySession } from '../../src/database';
import { processReview } from '../../src/utils/sm2';
import { Flashcard } from '../../src/components/Flashcard';
import { colors, typography } from '../../src/utils/styles';
import { useUser } from '../../src/contexts/UserContext';
import type { Deck, CardWithSRS, Rating } from '../../src/types';

const LESSON_SIZE = 25; // Maximum cards per study session

export default function StudyScreen() {
  const { deckId, demo } = useLocalSearchParams<{ deckId: string; demo?: string }>();
  const [deck, setDeck] = useState<Deck | null>(null);
  const [cards, setCards] = useState<CardWithSRS[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [sessionStats, setSessionStats] = useState({ reviewed: 0, correct: 0 });
  const [isComplete, setIsComplete] = useState(false);
  const [reviewedCards, setReviewedCards] = useState<Set<number>>(new Set());
  const sessionStartTime = useRef<number>(Date.now());
  const sessionSaved = useRef<boolean>(false);
  const { isDemo: isUserDemo } = useUser();
  
  // Demo mode from URL param or context
  const isDemo = demo === 'true' || isUserDemo;

  const loadCards = useCallback(async () => {
    if (!deckId) return;
    
    const [deckData, dueCards] = await Promise.all([
      getDeck(deckId),
      getDueCards(deckId, LESSON_SIZE), // Limit to lesson size
    ]);
    
    setDeck(deckData);
    setCards(dueCards);
    setIsLoading(false);
    
    if (dueCards.length === 0) {
      setIsComplete(true);
    }
  }, [deckId]);

  useEffect(() => {
    loadCards();
  }, [loadCards]);

  const handleFlip = () => {
    setShowAnswer(true);
  };

  const handleRate = async (rating: Rating) => {
    const currentCard = cards[currentIndex];
    
    // Process the review (update card SRS data) - skip for demo users
    if (!isDemo) {
      await processReview(currentCard, rating);
    }
    
    // Mark this card as reviewed
    setReviewedCards(prev => new Set(prev).add(currentCard.id));
    
    // Update session stats - need to calculate new values for saving
    const newReviewed = sessionStats.reviewed + 1;
    const newCorrect = rating >= 2 ? sessionStats.correct + 1 : sessionStats.correct;
    
    setSessionStats({
      reviewed: newReviewed,
      correct: newCorrect,
    });

    // Auto-advance to next card after rating
    if (currentIndex < cards.length - 1) {
      setCurrentIndex(prev => prev + 1);
      setShowAnswer(false);
    } else {
      // All cards have been seen - save session and complete (skip for demo users)
      if (!isDemo && !sessionSaved.current && newReviewed > 0) {
        sessionSaved.current = true;
        const endTime = Date.now();
        const duration = Math.round((endTime - sessionStartTime.current) / 1000);
        
        await saveStudySession({
          deckId: deckId!,
          deckName: deck?.name || 'Unknown Deck',
          cardsStudied: newReviewed,
          cardsCorrect: newCorrect,
          startTime: sessionStartTime.current,
          endTime: endTime,
          duration: duration,
        });
      }
      setIsComplete(true);
    }
  };

  const handlePrevious = () => {
    if (currentIndex > 0) {
      setCurrentIndex(prev => prev - 1);
      setShowAnswer(false);
    }
  };

  const handleNext = () => {
    if (currentIndex < cards.length - 1) {
      setCurrentIndex(prev => prev + 1);
      setShowAnswer(false);
    }
  };

  const handleFinish = async () => {
    await saveSession();
    setIsComplete(true);
  };

  const saveSession = async () => {
    // Don't save if demo user, already saved, or no cards reviewed
    if (isDemo || sessionSaved.current || sessionStats.reviewed === 0) return;
    
    sessionSaved.current = true;
    const endTime = Date.now();
    const duration = Math.round((endTime - sessionStartTime.current) / 1000);
    
    await saveStudySession({
      deckId: deckId!,
      deckName: deck?.name || 'Unknown Deck',
      cardsStudied: sessionStats.reviewed,
      cardsCorrect: sessionStats.correct,
      startTime: sessionStartTime.current,
      endTime: endTime,
      duration: duration,
    });
  };

  const handleClose = async () => {
    await saveSession();
    router.back();
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  if (isComplete) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
            <Ionicons name="close" size={28} color={colors.text} />
          </TouchableOpacity>
        </View>
        
        <View style={styles.completeContainer}>
          <View style={styles.completeIcon}>
            <Ionicons name="checkmark-circle" size={80} color={colors.success} />
          </View>
          <Text style={styles.completeTitle}>Session Complete!</Text>
          <Text style={styles.completeSubtitle}>
            {sessionStats.reviewed === 0 
              ? 'No cards due for review' 
              : `You reviewed ${sessionStats.reviewed} card${sessionStats.reviewed !== 1 ? 's' : ''}`
            }
          </Text>
          
          {sessionStats.reviewed > 0 && (
            <View style={styles.statsContainer}>
              <View style={styles.statBox}>
                <Text style={styles.statNumber}>{sessionStats.reviewed}</Text>
                <Text style={styles.statLabel}>Reviewed</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={[styles.statNumber, { color: colors.success }]}>
                  {sessionStats.correct}
                </Text>
                <Text style={styles.statLabel}>Correct</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statNumber}>
                  {sessionStats.reviewed > 0 
                    ? Math.round((sessionStats.correct / sessionStats.reviewed) * 100) 
                    : 0}%
                </Text>
                <Text style={styles.statLabel}>Accuracy</Text>
              </View>
            </View>
          )}
          
          <TouchableOpacity style={styles.doneButton} onPress={handleClose}>
            <Text style={styles.doneButtonText}>Done</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const currentCard = cards[currentIndex];
  const progress = ((currentIndex + 1) / cards.length) * 100;
  const isCardReviewed = reviewedCards.has(currentCard.id);

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
          <Ionicons name="close" size={28} color={colors.text} />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.deckName} numberOfLines={1}>{deck?.name}</Text>
          <Text style={styles.progress}>
            {currentIndex + 1} / {cards.length} {cards.length === LESSON_SIZE && '(Lesson)'}
          </Text>
        </View>
        <TouchableOpacity onPress={handleFinish} style={styles.closeButton}>
          <Text style={styles.finishText}>Finish</Text>
        </TouchableOpacity>
      </View>

      {/* Progress bar */}
      <View style={styles.progressBarContainer}>
        <View style={[styles.progressBar, { width: `${progress}%` }]} />
      </View>

      {/* Flashcard */}
      <View style={styles.cardContainer}>
        {isCardReviewed && (
          <View style={styles.reviewedBadge}>
            <Ionicons name="checkmark-circle" size={14} color={colors.success} />
            <Text style={styles.reviewedText}>Reviewed</Text>
          </View>
        )}
        <Flashcard
          card={currentCard}
          onRate={handleRate}
          showAnswer={showAnswer}
          onFlip={handleFlip}
        />
      </View>

      {/* Navigation buttons */}
      <View style={styles.navigationContainer}>
        <TouchableOpacity 
          style={[styles.navButton, currentIndex === 0 && styles.navButtonDisabled]}
          onPress={handlePrevious}
          disabled={currentIndex === 0}
        >
          <Ionicons 
            name="chevron-back" 
            size={24} 
            color={currentIndex === 0 ? colors.textLight : colors.primary} 
          />
          <Text style={[styles.navButtonText, currentIndex === 0 && styles.navButtonTextDisabled]}>
            Previous
          </Text>
        </TouchableOpacity>

        <View style={styles.navIndicator}>
          <Text style={styles.navIndicatorText}>
            {currentIndex + 1} of {cards.length}
          </Text>
        </View>

        <TouchableOpacity 
          style={[styles.navButton, currentIndex === cards.length - 1 && styles.navButtonDisabled]}
          onPress={handleNext}
          disabled={currentIndex === cards.length - 1}
        >
          <Text style={[styles.navButtonText, currentIndex === cards.length - 1 && styles.navButtonTextDisabled]}>
            Next
          </Text>
          <Ionicons 
            name="chevron-forward" 
            size={24} 
            color={currentIndex === cards.length - 1 ? colors.textLight : colors.primary} 
          />
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  closeButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  finishText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.primary,
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  deckName: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
  },
  progress: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  progressBarContainer: {
    height: 4,
    backgroundColor: colors.border,
    marginHorizontal: 16,
    borderRadius: 2,
  },
  progressBar: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: 2,
  },
  cardContainer: {
    flex: 1,
    justifyContent: 'center',
    paddingBottom: 20,
  },
  reviewedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    marginBottom: 8,
  },
  reviewedText: {
    fontSize: 12,
    color: colors.success,
    fontWeight: '500',
  },
  navigationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
  },
  navButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: colors.primary + '10',
    gap: 4,
  },
  navButtonDisabled: {
    backgroundColor: colors.border,
  },
  navButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.primary,
  },
  navButtonTextDisabled: {
    color: colors.textLight,
  },
  navIndicator: {
    alignItems: 'center',
  },
  navIndicatorText: {
    fontSize: 14,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  completeContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  completeIcon: {
    marginBottom: 24,
  },
  completeTitle: {
    ...typography.h1,
    textAlign: 'center',
  },
  completeSubtitle: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: 8,
  },
  statsContainer: {
    flexDirection: 'row',
    marginTop: 32,
    marginBottom: 40,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  statNumber: {
    fontSize: 32,
    fontWeight: '700',
    color: colors.text,
  },
  statLabel: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 4,
  },
  doneButton: {
    backgroundColor: colors.primary,
    paddingVertical: 16,
    paddingHorizontal: 48,
    borderRadius: 12,
  },
  doneButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});
