import React, { useState, useCallback } from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  StyleSheet, 
  Dimensions,
  Pressable 
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  interpolate,
  Easing,
} from 'react-native-reanimated';
import { colors } from '../utils/styles';
import { Rating, CardWithSRS } from '../types';
import { previewNextIntervals } from '../utils/sm2';

const { width } = Dimensions.get('window');
const CARD_WIDTH = width - 40;
const CARD_HEIGHT = 280;

interface FlashcardProps {
  card: CardWithSRS;
  onRate: (rating: Rating) => void;
  showAnswer: boolean;
  onFlip: () => void;
}

export function Flashcard({ card, onRate, showAnswer, onFlip }: FlashcardProps) {
  const rotation = useSharedValue(0);
  const intervals = previewNextIntervals(card);

  React.useEffect(() => {
    rotation.value = withTiming(showAnswer ? 180 : 0, {
      duration: 400,
      easing: Easing.out(Easing.cubic),
    });
  }, [showAnswer]);

  const frontAnimatedStyle = useAnimatedStyle(() => {
    const rotateY = interpolate(rotation.value, [0, 180], [0, 180]);
    return {
      transform: [{ perspective: 1000 }, { rotateY: `${rotateY}deg` }],
      opacity: rotation.value < 90 ? 1 : 0,
    };
  });

  const backAnimatedStyle = useAnimatedStyle(() => {
    const rotateY = interpolate(rotation.value, [0, 180], [180, 360]);
    return {
      transform: [{ perspective: 1000 }, { rotateY: `${rotateY}deg` }],
      opacity: rotation.value > 90 ? 1 : 0,
    };
  });

  return (
    <View style={styles.container}>
      <Pressable onPress={onFlip} style={styles.cardContainer}>
        {/* Front of card */}
        <Animated.View style={[styles.card, frontAnimatedStyle]}>
          <Text style={styles.cardLabel}>Front</Text>
          <View style={styles.cardContent}>
            <Text style={styles.cardText}>{card.front}</Text>
          </View>
          <Text style={styles.tapHint}>Tap to flip</Text>
        </Animated.View>

        {/* Back of card */}
        <Animated.View style={[styles.card, styles.cardBack, backAnimatedStyle]}>
          <Text style={styles.cardLabel}>Back</Text>
          <View style={styles.cardContent}>
            {/* Show pinyin */}
            <Text style={styles.pinyinText}>{card.back}</Text>
            {/* Show kanji (Chinese characters) */}
            {card.kanji ? (
              <Text style={styles.kanjiText}>{card.kanji}</Text>
            ) : null}
            {card.notes ? (
              <Text style={styles.notesText}>{card.notes}</Text>
            ) : null}
          </View>
        </Animated.View>
      </Pressable>

      {/* Rating buttons - only show when answer is visible */}
      {showAnswer && (
        <View style={styles.ratingContainer}>
          <TouchableOpacity
            style={[styles.ratingButton, { backgroundColor: colors.again }]}
            onPress={() => onRate(Rating.Again)}
          >
            <Text style={styles.ratingLabel}>Again</Text>
            <Text style={styles.ratingInterval}>{intervals[Rating.Again]}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.ratingButton, { backgroundColor: colors.hard }]}
            onPress={() => onRate(Rating.Hard)}
          >
            <Text style={styles.ratingLabel}>Hard</Text>
            <Text style={styles.ratingInterval}>{intervals[Rating.Hard]}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.ratingButton, { backgroundColor: colors.good }]}
            onPress={() => onRate(Rating.Good)}
          >
            <Text style={styles.ratingLabel}>Good</Text>
            <Text style={styles.ratingInterval}>{intervals[Rating.Good]}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.ratingButton, { backgroundColor: colors.easy }]}
            onPress={() => onRate(Rating.Easy)}
          >
            <Text style={styles.ratingLabel}>Easy</Text>
            <Text style={styles.ratingInterval}>{intervals[Rating.Easy]}</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardContainer: {
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
  },
  card: {
    position: 'absolute',
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 20,
    backfaceVisibility: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 10,
  },
  cardBack: {
    backgroundColor: colors.surface,
  },
  cardLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 12,
  },
  cardContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardText: {
    fontSize: 28,
    fontWeight: '600',
    color: colors.text,
    textAlign: 'center',
    lineHeight: 36,
  },
  pinyinText: {
    fontSize: 24,
    fontWeight: '600',
    color: colors.primary,
    textAlign: 'center',
    marginBottom: 8,
  },
  kanjiText: {
    fontSize: 48,
    fontWeight: '600',
    color: colors.text,
    textAlign: 'center',
    marginTop: 8,
  },
  notesText: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: 16,
    fontStyle: 'italic',
  },
  tapHint: {
    fontSize: 13,
    color: colors.textLight,
    textAlign: 'center',
  },
  ratingContainer: {
    flexDirection: 'row',
    marginTop: 24,
    paddingHorizontal: 20,
    gap: 8,
  },
  ratingButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  ratingLabel: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 14,
  },
  ratingInterval: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 11,
    marginTop: 2,
  },
});
