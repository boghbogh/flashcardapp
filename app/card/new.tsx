import React, { useState } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { createCard } from '../../src/database';
import { colors, commonStyles } from '../../src/utils/styles';

export default function NewCardScreen() {
  const { deckId } = useLocalSearchParams<{ deckId: string }>();
  const [front, setFront] = useState('');
  const [back, setBack] = useState('');
  const [notes, setNotes] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleCreate = async () => {
    if (!front.trim() || !back.trim() || !deckId) return;
    
    setIsSubmitting(true);
    try {
      const tags = tagsInput
        .split(',')
        .map(t => t.trim())
        .filter(t => t.length > 0);

      await createCard({ 
        deckId: deckId,
        front: front.trim(), 
        back: back.trim(),
        notes: notes.trim(),
        tags,
      });
      
      // Clear form for adding another card
      setFront('');
      setBack('');
      setNotes('');
      setTagsInput('');
      
      // Go back to deck view
      router.back();
    } catch (error) {
      console.error('Error creating card:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreateAndAddAnother = async () => {
    if (!front.trim() || !back.trim() || !deckId) return;
    
    setIsSubmitting(true);
    try {
      const tags = tagsInput
        .split(',')
        .map(t => t.trim())
        .filter(t => t.length > 0);

      await createCard({ 
        deckId: deckId,
        front: front.trim(), 
        back: back.trim(),
        notes: notes.trim(),
        tags,
      });
      
      // Clear form for adding another card
      setFront('');
      setBack('');
      setNotes('');
      setTagsInput('');
    } catch (error) {
      console.error('Error creating card:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const isValid = front.trim() && back.trim();

  return (
    <KeyboardAvoidingView 
      style={commonStyles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.content}>
        <View style={commonStyles.inputContainer}>
          <Text style={commonStyles.inputLabel}>Front (Word/Phrase) *</Text>
          <TextInput
            style={[commonStyles.input, styles.largeInput]}
            value={front}
            onChangeText={setFront}
            placeholder="e.g., Hola"
            placeholderTextColor={colors.textLight}
            autoFocus
            multiline
          />
        </View>

        <View style={commonStyles.inputContainer}>
          <Text style={commonStyles.inputLabel}>Back (Translation/Definition) *</Text>
          <TextInput
            style={[commonStyles.input, styles.largeInput]}
            value={back}
            onChangeText={setBack}
            placeholder="e.g., Hello"
            placeholderTextColor={colors.textLight}
            multiline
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

        <View style={styles.buttonRow}>
          <TouchableOpacity 
            style={[styles.secondaryButton, !isValid && styles.buttonDisabled]}
            onPress={handleCreateAndAddAnother}
            disabled={!isValid || isSubmitting}
          >
            <Text style={[styles.secondaryButtonText, !isValid && styles.buttonTextDisabled]}>
              Save & Add Another
            </Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[commonStyles.button, styles.primaryButton, !isValid && styles.buttonDisabled]}
            onPress={handleCreate}
            disabled={!isValid || isSubmitting}
          >
            <Text style={commonStyles.buttonText}>
              {isSubmitting ? 'Saving...' : 'Save Card'}
            </Text>
          </TouchableOpacity>
        </View>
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
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  primaryButton: {
    flex: 1,
  },
  secondaryButton: {
    flex: 1,
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: colors.primary,
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButtonText: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: '600',
  },
  buttonDisabled: {
    backgroundColor: colors.border,
    borderColor: colors.border,
  },
  buttonTextDisabled: {
    color: colors.textLight,
  },
});
