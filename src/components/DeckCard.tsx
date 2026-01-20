import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, typography } from '../utils/styles';
import type { Deck, DeckStats } from '../types';

interface DeckCardProps {
  deck: Deck;
  stats?: DeckStats;
  onPress: () => void;
  onStudyPress: () => void;
  onLongPress?: () => void;
}

export function DeckCard({ deck, stats, onPress, onStudyPress, onLongPress }: DeckCardProps) {
  const hasDueCards = stats && stats.dueToday > 0;

  return (
    <TouchableOpacity 
      style={styles.container} 
      onPress={onPress}
      onLongPress={onLongPress}
      activeOpacity={0.7}
    >
      <View style={styles.content}>
        <View style={styles.header}>
          <View style={styles.iconContainer}>
            <Ionicons name="albums-outline" size={24} color={colors.primary} />
          </View>
          <View style={styles.info}>
            <Text style={styles.title} numberOfLines={1}>{deck.name}</Text>
            {deck.description ? (
              <Text style={styles.description} numberOfLines={1}>{deck.description}</Text>
            ) : null}
          </View>
        </View>
        
        {stats && (
          <View style={styles.statsRow}>
            <View style={styles.stat}>
              <Text style={styles.statValue}>{stats.totalCards}</Text>
              <Text style={styles.statLabel}>Total</Text>
            </View>
            <View style={styles.stat}>
              <Text style={[styles.statValue, hasDueCards && styles.dueValue]}>
                {stats.dueToday}
              </Text>
              <Text style={styles.statLabel}>Due</Text>
            </View>
            <View style={styles.stat}>
              <Text style={styles.statValue}>{stats.newCards}</Text>
              <Text style={styles.statLabel}>New</Text>
            </View>
            <TouchableOpacity 
              style={[styles.studyButton, !hasDueCards && styles.studyButtonDisabled]}
              onPress={onStudyPress}
              disabled={!hasDueCards}
            >
              <Ionicons 
                name="play" 
                size={20} 
                color={hasDueCards ? '#FFFFFF' : colors.textLight} 
              />
              <Text style={[styles.studyButtonText, !hasDueCards && styles.studyButtonTextDisabled]}>
                Study
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  content: {
    padding: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: colors.primary + '15',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  info: {
    flex: 1,
  },
  title: {
    ...typography.h3,
    marginBottom: 2,
  },
  description: {
    ...typography.bodySmall,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  stat: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text,
  },
  dueValue: {
    color: colors.primary,
  },
  statLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  studyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    gap: 6,
  },
  studyButtonDisabled: {
    backgroundColor: colors.border,
  },
  studyButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 14,
  },
  studyButtonTextDisabled: {
    color: colors.textLight,
  },
});
