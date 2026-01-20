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
import { router } from 'expo-router';
import { createDeck } from '../../src/database';
import { useApp } from '../../src/hooks/useApp';
import { colors, commonStyles, typography } from '../../src/utils/styles';

export default function NewDeckScreen() {
  const { refreshDecks } = useApp();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleCreate = async () => {
    if (!name.trim()) return;
    
    setIsSubmitting(true);
    try {
      const deck = await createDeck({ 
        name: name.trim(), 
        description: description.trim() 
      });
      await refreshDecks();
      router.replace(`/deck/${deck.id}`);
    } catch (error) {
      console.error('Error creating deck:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView 
      style={commonStyles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.content}>
        <View style={commonStyles.inputContainer}>
          <Text style={commonStyles.inputLabel}>Deck Name *</Text>
          <TextInput
            style={commonStyles.input}
            value={name}
            onChangeText={setName}
            placeholder="e.g., Spanish Vocabulary"
            placeholderTextColor={colors.textLight}
            autoFocus
          />
        </View>

        <View style={commonStyles.inputContainer}>
          <Text style={commonStyles.inputLabel}>Description (optional)</Text>
          <TextInput
            style={[commonStyles.input, styles.textArea]}
            value={description}
            onChangeText={setDescription}
            placeholder="What is this deck about?"
            placeholderTextColor={colors.textLight}
            multiline
            numberOfLines={3}
          />
        </View>

        <TouchableOpacity 
          style={[commonStyles.button, !name.trim() && styles.buttonDisabled]}
          onPress={handleCreate}
          disabled={!name.trim() || isSubmitting}
        >
          <Text style={commonStyles.buttonText}>
            {isSubmitting ? 'Creating...' : 'Create Deck'}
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
  textArea: {
    height: 100,
    textAlignVertical: 'top',
    paddingTop: 12,
  },
  buttonDisabled: {
    backgroundColor: colors.textLight,
  },
});
