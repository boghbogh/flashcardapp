import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, typography } from '../utils/styles';
import type { CardWithSRS } from '../types';

interface CardListItemProps {
  card: CardWithSRS;
  onPress: () => void;
  onDelete: () => void;
}

export function CardListItem({ card, onPress, onDelete }: CardListItemProps) {
  const tags = JSON.parse(card.tags || '[]') as string[];
  const isDue = card.nextReview <= Date.now();

  return (
    <TouchableOpacity style={styles.container} onPress={onPress} activeOpacity={0.7}>
      <View style={styles.content}>
        <View style={styles.mainContent}>
          <Text style={styles.front} numberOfLines={1}>{card.front}</Text>
          <Text style={styles.back} numberOfLines={1}>{card.back}</Text>
          {tags.length > 0 && (
            <View style={styles.tagsRow}>
              {tags.slice(0, 3).map((tag, index) => (
                <View key={index} style={styles.tag}>
                  <Text style={styles.tagText}>{tag}</Text>
                </View>
              ))}
              {tags.length > 3 && (
                <Text style={styles.moreText}>+{tags.length - 3}</Text>
              )}
            </View>
          )}
        </View>
        <View style={styles.rightSection}>
          {isDue && (
            <View style={styles.dueBadge}>
              <Text style={styles.dueText}>Due</Text>
            </View>
          )}
          <TouchableOpacity onPress={onDelete} style={styles.deleteButton}>
            <Ionicons name="trash-outline" size={18} color={colors.danger} />
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    borderRadius: 10,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 2,
    elevation: 1,
  },
  content: {
    flexDirection: 'row',
    padding: 14,
  },
  mainContent: {
    flex: 1,
  },
  front: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 4,
  },
  back: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 8,
    gap: 4,
  },
  tag: {
    backgroundColor: colors.primary + '15',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  tagText: {
    fontSize: 11,
    color: colors.primary,
    fontWeight: '500',
  },
  moreText: {
    fontSize: 11,
    color: colors.textSecondary,
    alignSelf: 'center',
    marginLeft: 4,
  },
  rightSection: {
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginLeft: 12,
  },
  dueBadge: {
    backgroundColor: colors.primary + '15',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
  dueText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.primary,
  },
  deleteButton: {
    padding: 4,
  },
});
