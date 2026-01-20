import React from 'react';
import { 
  View, 
  Text, 
  FlatList, 
  TouchableOpacity, 
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../src/hooks/useApp';
import { DeckCard } from '../src/components/DeckCard';
import { deleteDeck } from '../src/database';
import { colors, commonStyles, typography } from '../src/utils/styles';
import { useUser } from '../src/contexts/UserContext';

export default function HomeScreen() {
  const { isReady, decks, deckStats, refreshDecks } = useApp();
  const { isDemo } = useUser();

  const handleDeckPress = (deckId: number) => {
    router.push(`/deck/${deckId}`);
  };

  const handleStudyPress = (deckId: number) => {
    router.push(`/study/${deckId}${isDemo ? '?demo=true' : ''}`);
  };

  const handleDeleteDeck = (deckId: number, deckName: string) => {
    Alert.alert(
      'Delete Deck',
      `Are you sure you want to delete "${deckName}"? All cards in this deck will be permanently deleted.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Delete', 
          style: 'destructive',
          onPress: async () => {
            await deleteDeck(deckId);
            await refreshDecks();
          },
        },
      ]
    );
  };

  if (!isReady) {
    return (
      <View style={[commonStyles.container, commonStyles.center]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={commonStyles.container}>
      {isDemo && (
        <View style={styles.demoBanner}>
          <Ionicons name="eye-outline" size={16} color="#856404" />
          <Text style={styles.demoBannerText}>Demo Mode - View Only</Text>
        </View>
      )}
      {decks.length === 0 ? (
        <View style={commonStyles.emptyState}>
          <Ionicons name="albums-outline" size={64} color={colors.textLight} />
          <Text style={commonStyles.emptyStateText}>
            {isDemo ? 'No decks available.' : 'No decks yet. Create your first deck to start learning!'}
          </Text>
          {!isDemo && (
            <TouchableOpacity 
              style={[commonStyles.button, { marginTop: 20 }]}
              onPress={() => router.push('/deck/new')}
            >
              <Text style={commonStyles.buttonText}>Create Deck</Text>
            </TouchableOpacity>
          )}
        </View>
      ) : (
        <FlatList
          data={decks}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <DeckCard
              deck={item}
              stats={deckStats.get(item.id)}
              onPress={() => handleDeckPress(item.id)}
              onStudyPress={() => handleStudyPress(item.id)}
              onLongPress={isDemo ? undefined : () => handleDeleteDeck(item.id, item.name)}
            />
          )}
          ListHeaderComponent={
            <TouchableOpacity 
              style={styles.historyButton}
              onPress={() => router.push('/history')}
            >
              <Ionicons name="time-outline" size={20} color={colors.primary} />
              <Text style={styles.historyButtonText}>Study History</Text>
              <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          }
        />
      )}

      {!isDemo && (
        <TouchableOpacity 
          style={commonStyles.fab}
          onPress={() => router.push('/deck/new')}
        >
          <Ionicons name="add" size={28} color="#FFFFFF" />
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  listContent: {
    padding: 16,
    paddingBottom: 100,
  },
  demoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff3cd',
    paddingVertical: 8,
    paddingHorizontal: 16,
    gap: 8,
  },
  demoBannerText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#856404',
  },
  historyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  historyButtonText: {
    flex: 1,
    fontSize: 16,
    fontWeight: '500',
    color: colors.text,
    marginLeft: 12,
  },
});
