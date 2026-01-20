import React, { useState, useEffect, useCallback } from 'react';
import { 
  View, 
  Text, 
  FlatList, 
  TouchableOpacity, 
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { router, useLocalSearchParams, useFocusEffect, Stack } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { getDeck, getCardsForDeck, deleteCard, getDeckStats } from '../../src/database';
import { CardListItem } from '../../src/components/CardListItem';
import { colors, commonStyles, typography } from '../../src/utils/styles';
import { useUser } from '../../src/contexts/UserContext';
import type { Deck, CardWithSRS, DeckStats } from '../../src/types';

export default function DeckDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [deck, setDeck] = useState<Deck | null>(null);
  const [cards, setCards] = useState<CardWithSRS[]>([]);
  const [stats, setStats] = useState<DeckStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { isDemo } = useUser();

  const loadDeck = useCallback(async () => {
    if (!id) return;
    
    const [deckData, cardsData, statsData] = await Promise.all([
      getDeck(id),
      getCardsForDeck(id),
      getDeckStats(id),
    ]);
    
    setDeck(deckData);
    setCards(cardsData);
    setStats(statsData);
    setIsLoading(false);
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      loadDeck();
    }, [loadDeck])
  );

  const handleDeleteCard = (cardId: string | number, cardFront: string) => {
    Alert.alert(
      'Delete Card',
      `Delete "${cardFront}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Delete', 
          style: 'destructive',
          onPress: async () => {
            await deleteCard(cardId);
            await loadDeck();
          },
        },
      ]
    );
  };

  if (isLoading || !deck) {
    return (
      <View style={[commonStyles.container, commonStyles.center]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={commonStyles.container}>
      <Stack.Screen options={{ title: deck.name }} />
      
      {/* Stats header */}
      {stats && (
        <View style={styles.statsHeader}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{stats.totalCards}</Text>
            <Text style={styles.statLabel}>Total</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statValue, stats.dueToday > 0 && styles.dueValue]}>
              {stats.dueToday}
            </Text>
            <Text style={styles.statLabel}>Due</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{stats.newCards}</Text>
            <Text style={styles.statLabel}>New</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{stats.learned}</Text>
            <Text style={styles.statLabel}>Learned</Text>
          </View>
        </View>
      )}

      {/* Action buttons */}
      <View style={styles.actionsRow}>
        <TouchableOpacity 
          style={[styles.actionButton, stats && stats.dueToday === 0 && styles.actionButtonDisabled]}
          onPress={() => router.push(`/study/${id}${isDemo ? '?demo=true' : ''}`)}
          disabled={!stats || stats.dueToday === 0}
        >
          <Ionicons name="play" size={20} color={stats && stats.dueToday > 0 ? colors.primary : colors.textLight} />
          <Text style={[styles.actionButtonText, stats && stats.dueToday === 0 && styles.actionButtonTextDisabled]}>
            Study ({stats?.dueToday || 0})
          </Text>
        </TouchableOpacity>

        {!isDemo && (
          <TouchableOpacity 
            style={styles.actionButton}
            onPress={() => router.push(`/import/${id}`)}
          >
            <Ionicons name="cloud-upload-outline" size={20} color={colors.primary} />
            <Text style={styles.actionButtonText}>Import</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Cards list */}
      {cards.length === 0 ? (
        <View style={commonStyles.emptyState}>
          <Ionicons name="documents-outline" size={56} color={colors.textLight} />
          <Text style={commonStyles.emptyStateText}>
            No cards yet. Add your first card to start learning!
          </Text>
        </View>
      ) : (
        <FlatList
          data={cards}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <CardListItem
              card={item}
              onPress={() => router.push(`/card/${item.id}/edit?deckId=${id}`)}
              onDelete={() => handleDeleteCard(item.id, item.front)}
            />
          )}
        />
      )}

      {/* Add card FAB - hidden for demo users */}
      {!isDemo && (
        <TouchableOpacity 
          style={commonStyles.fab}
          onPress={() => router.push(`/card/new?deckId=${id}`)}
        >
          <Ionicons name="add" size={28} color="#FFFFFF" />
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  statsHeader: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    paddingVertical: 16,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 22,
    fontWeight: '700',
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
  actionsRow: {
    flexDirection: 'row',
    padding: 12,
    gap: 12,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    paddingVertical: 12,
    borderRadius: 10,
    gap: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  actionButtonDisabled: {
    opacity: 0.5,
  },
  actionButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.primary,
  },
  actionButtonTextDisabled: {
    color: colors.textLight,
  },
  listContent: {
    padding: 12,
    paddingBottom: 100,
  },
});
