import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { getCard, updateCard } from '../../../src/database';
import { colors, commonStyles } from '../../../src/utils/styles';
import type { CardWithSRS } from '../../../src/types';

export default function EditCardScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [card, setCard] = useState<CardWithSRS | null>(null);
  const [front, setFront] = useState('');
  const [back, setBack] = useState('');
  const [kanji, setKanji] = useState('');
  const [notes, setNotes] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    async function loadCard() {
      if (!id) return;
      const cardData = await getCard(id);
      if (cardData) {
        setCard(cardData);
        setFront(cardData.front);
        setBack(cardData.back);
        setKanji(cardData.kanji || '');
        setNotes(cardData.notes);
        const tags = JSON.parse(cardData.tags || '[]') as string[];
        setTagsInput(tags.join(', '));
      }
      setIsLoading(false);
    }
    loadCard();
  }, [id]);

  const handleSave = async () => {
    if (!front.trim() || !back.trim() || !id) return;
    
    setIsSubmitting(true);
    try {
      const tags = tagsInput
        .split(',')
        .map(t => t.trim())
        .filter(t => t.length > 0);

      await updateCard(id, { 
        front: front.trim(), 
        back: back.trim(),
        kanji: kanji.trim(),
        notes: notes.trim(),
        tags,
      });
      
      router.back();
    } catch (error) {
      console.error('Error updating card:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <View style={[commonStyles.container, commonStyles.center]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!card) {
    return (
      <View style={[commonStyles.container, commonStyles.center]}>
        <Text>Card not found</Text>
      </View>
    );
  }

  const isValid = front.trim() && back.trim();

  return (
    <KeyboardAvoidingView 
      style={commonStyles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.content}>
        <View style={commonStyles.inputContainer}>
          <Text style={commonStyles.inputLabel}>Front (English) *</Text>
          <TextInput
            style={[commonStyles.input, styles.largeInput]}
            value={front}
            onChangeText={setFront}
            placeholder="e.g., Hello"
            placeholderTextColor={colors.textLight}
            multiline
          />
        </View>

        <View style={commonStyles.inputContainer}>
          <Text style={commonStyles.inputLabel}>Pinyin *</Text>
          <TextInput
            style={[commonStyles.input, styles.largeInput]}
            value={back}
            onChangeText={setBack}
            placeholder="e.g., nǐ hǎo"
            placeholderTextColor={colors.textLight}
            multiline
          />
        </View>

        <View style={commonStyles.inputContainer}>
          <Text style={commonStyles.inputLabel}>Hanzi (Chinese Characters)</Text>
          <TextInput
            style={[commonStyles.input, styles.kanjiInput]}
            value={kanji}
            onChangeText={setKanji}
            placeholder="e.g., 你好"
            placeholderTextColor={colors.textLight}
          />
        </View>

        <View style={commonStyles.inputContainer}>
          <Text style={commonStyles.inputLabel}>Notes / Context (optional)</Text>
          <TextInput
            style={[commonStyles.input, styles.textArea]}
            value={notes}
            onChangeText={setNotes}
            placeholder="e.g., Informal greeting, used with friends"
            placeholderTextColor={colors.textLight}
            multiline
            numberOfLines={3}
          />
        </View>

        <View style={commonStyles.inputContainer}>
          <Text style={commonStyles.inputLabel}>Tags (optional, comma-separated)</Text>
          <TextInput
            style={commonStyles.input}
            value={tagsInput}
            onChangeText={setTagsInput}
            placeholder="e.g., Greeting, Informal, Lesson 1"
            placeholderTextColor={colors.textLight}
          />
        </View>

        {/* SRS Info */}
        <View style={styles.srsInfo}>
          <Text style={styles.srsTitle}>Learning Stats</Text>
          <View style={styles.srsRow}>
            <View style={styles.srsItem}>
              <Text style={styles.srsLabel}>Reviews</Text>
              <Text style={styles.srsValue}>{card.repetitions}</Text>
            </View>
            <View style={styles.srsItem}>
              <Text style={styles.srsLabel}>Interval</Text>
              <Text style={styles.srsValue}>{card.interval} days</Text>
            </View>
            <View style={styles.srsItem}>
              <Text style={styles.srsLabel}>Ease</Text>
              <Text style={styles.srsValue}>{card.easeFactor.toFixed(2)}</Text>
            </View>
          </View>
        </View>

        <TouchableOpacity 
          style={[commonStyles.button, !isValid && styles.buttonDisabled]}
          onPress={handleSave}
          disabled={!isValid || isSubmitting}
        >
          <Text style={commonStyles.buttonText}>
            {isSubmitting ? 'Saving...' : 'Save Changes'}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: 16,
  },
  largeInput: {
    minHeight: 60,
    fontSize: 18,
    textAlignVertical: 'top',
    paddingTop: 14,
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
    paddingTop: 12,
  },
  kanjiInput: {
    fontSize: 24,
    textAlign: 'center',
  },
  buttonDisabled: {
    backgroundColor: colors.textLight,
  },
  srsInfo: {
    backgroundColor: colors.surface,
    borderRadius: 10,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: colors.border,
  },
  srsTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textSecondary,
    marginBottom: 12,
  },
  srsRow: {
    flexDirection: 'row',
  },
  srsItem: {
    flex: 1,
    alignItems: 'center',
  },
  srsLabel: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  srsValue: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text,
    marginTop: 4,
  },
});
