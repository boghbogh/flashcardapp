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
  Alert,
  ActivityIndicator,
  Modal,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import * as XLSX from 'xlsx';
import { smartImportCards, getExternalIds } from '../../src/database';
import { colors, commonStyles } from '../../src/utils/styles';
import { batchTranslateToHanzi } from '../../src/utils/translate';

interface ParsedCard {
  externalId?: string;
  front: string; // English
  back: string; // Pinyin
  kanji?: string; // Chinese characters (Hanzi)
  notes?: string;
  tags?: string[];
}

export default function ImportScreen() {
  const { deckId } = useLocalSearchParams<{ deckId: string }>();
  const [parsedCards, setParsedCards] = useState<ParsedCard[]>([]);
  const [fileName, setFileName] = useState<string | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const [importStatus, setImportStatus] = useState('');

  const handlePickExcel = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: [
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          'application/vnd.ms-excel',
          'text/csv',
        ],
        copyToCacheDirectory: true,
      });

      if (result.canceled) return;

      const file = result.assets[0];
      setFileName(file.name);

      // Read the file
      const response = await fetch(file.uri);
      const arrayBuffer = await response.arrayBuffer();
      
      // Parse Excel
      const workbook = XLSX.read(arrayBuffer, { type: 'array' });
      const sheetName = workbook.SheetNames[0];
      const sheet = workbook.Sheets[sheetName];
      
      // Convert to JSON
      const data = XLSX.utils.sheet_to_json<Record<string, any>>(sheet);
      
      alert(`Excel loaded: ${data.length} rows found. First row keys: ${data.length > 0 ? Object.keys(data[0]).join(', ') : 'none'}`);
      
      // Map to cards
      const cards: ParsedCard[] = [];
      
      for (const row of data) {
        const keys = Object.keys(row);
        
        // Find columns (case-insensitive)
        const idKey = keys.find(k => k.toLowerCase() === 'id');
        const frontKey = keys.find(k => 
          k.toLowerCase() === 'english' || 
          k.toLowerCase() === 'front' ||
          k.toLowerCase() === 'word'
        );
        const pinyinKey = keys.find(k => 
          k.toLowerCase() === 'pinyin' ||
          k.toLowerCase() === 'back'
        );
        
        if (frontKey && pinyinKey && row[frontKey] && row[pinyinKey]) {
          const card: ParsedCard = {
            front: String(row[frontKey]).trim(),
            back: String(row[pinyinKey]).trim(),
            kanji: '',
          };
          
          if (idKey && row[idKey]) {
            card.externalId = String(row[idKey]).trim();
          }
          
          cards.push(card);
        }
      }
      
      alert(`Parsed ${cards.length} cards from Excel`);
      
      setParsedCards(cards);
      console.log('Parsed cards:', cards);
      
      if (cards.length === 0) {
        Alert.alert(
          'No Cards Found',
          'Could not parse cards. Make sure your Excel has columns: ID, English, Pinyin'
        );
      }
    } catch (error) {
      console.error('Error picking file:', error);
      Alert.alert('Error', 'Failed to read the Excel file.');
    }
  };

  const handleImport = async () => {
    if (!deckId || parsedCards.length === 0) {
      alert('No cards to import');
      return;
    }
    
    setIsImporting(true);
    setImportStatus('Checking for duplicates...');
    
    try {
      // Get existing external IDs to filter out duplicates BEFORE translation
      const existingIds = await getExternalIds(deckId);
      
      // Filter out cards that already exist (by external ID)
      const newCards = parsedCards.filter(card => {
        if (!card.externalId) return true; // Cards without ID are always imported
        return !existingIds.has(card.externalId);
      });
      
      const skippedCount = parsedCards.length - newCards.length;
      
      if (newCards.length === 0) {
        setIsImporting(false);
        Alert.alert(
          'No New Cards',
          `All ${skippedCount} cards already exist in the deck.`,
          [{ text: 'OK', onPress: () => router.replace('/') }]
        );
        return;
      }
      
      alert(`Found ${newCards.length} new cards (${skippedCount} duplicates skipped). Translating...`);
      
      setImportStatus(`Translating ${newCards.length} words to Chinese...`);
      
      // Get English words only for NEW cards
      const englishWords = newCards.map(c => c.front);
      
      // Batch translate to Hanzi (only for new cards)
      const hanziResults = await batchTranslateToHanzi(englishWords);
      
      alert(`Translation complete! Got ${hanziResults.length} results`);
      
      // Update cards with Hanzi
      const cardsWithHanzi = newCards.map((card, index) => ({
        ...card,
        kanji: hanziResults[index],
      }));
      
      setImportStatus('Saving cards...');
      
      // Import cards - handle both with and without external IDs
      const cardsWithIds = cardsWithHanzi.filter(c => c.externalId);
      const cardsWithoutIds = cardsWithHanzi.filter(c => !c.externalId);
      
      let importedCount = 0;
      
      if (cardsWithIds.length > 0) {
        const result = await smartImportCards(deckId, cardsWithIds as Array<ParsedCard & { externalId: string }>);
        importedCount += result.imported;
      }
      
      // For cards without IDs, use bulk import
      if (cardsWithoutIds.length > 0) {
        const { bulkImportCards } = await import('../../src/database');
        const count = await bulkImportCards(deckId, cardsWithoutIds);
        importedCount += count;
      }
      
      setIsImporting(false);
      
      // Navigate away immediately, show alert after
      router.replace('/');
      
      Alert.alert(
        'Import Complete',
        `Imported ${importedCount} cards.${skippedCount > 0 ? `\nSkipped ${skippedCount} existing cards.` : ''}`
      );
      
    } catch (error: any) {
      setIsImporting(false);
      alert(`Import error: ${error.message}`);
      Alert.alert('Import Failed', error.message || 'An error occurred.');
    }
  };

  const hasExternalIds = parsedCards.some(c => c.externalId);

  return (
    <KeyboardAvoidingView 
      style={commonStyles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Loading overlay */}
      <Modal visible={isImporting} transparent animationType="fade">
        <View style={styles.overlay}>
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={styles.loadingText}>{importStatus}</Text>
            <Text style={styles.loadingSubtext}>Please wait...</Text>
          </View>
        </View>
      </Modal>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.infoBox}>
          <Ionicons name="information-circle-outline" size={20} color={colors.primary} />
          <Text style={styles.infoText}>
            Upload your Excel file (.xlsx, .xls, .csv).{'\n\n'}
            <Text style={styles.infoHighlight}>Required columns:</Text>{'\n'}
            • <Text style={styles.infoHighlight}>ID</Text> - Unique identifier{'\n'}
            • <Text style={styles.infoHighlight}>English</Text> - English word{'\n'}
            • <Text style={styles.infoHighlight}>Pinyin</Text> - Chinese pronunciation{'\n\n'}
            Hanzi will be auto-generated via Google Translate.
          </Text>
        </View>

        <TouchableOpacity style={styles.uploadButton} onPress={handlePickExcel}>
          <Ionicons name="cloud-upload-outline" size={32} color={colors.primary} />
          <Text style={styles.uploadButtonText}>
            {fileName ? fileName : 'Select Excel File'}
          </Text>
          {fileName && (
            <Text style={styles.uploadButtonSubtext}>Tap to select a different file</Text>
          )}
        </TouchableOpacity>

        {/* Preview */}
        {parsedCards.length > 0 && (
          <View style={styles.previewContainer}>
            <View style={styles.previewHeader}>
              <Text style={styles.previewTitle}>
                Preview ({parsedCards.length} card{parsedCards.length !== 1 ? 's' : ''})
              </Text>
              <View style={styles.badgeRow}>
                {hasExternalIds && (
                  <View style={styles.smartBadge}>
                    <Ionicons name="shield-checkmark" size={12} color={colors.success} />
                    <Text style={styles.smartBadgeText}>Smart Import</Text>
                  </View>
                )}
                <View style={[styles.smartBadge, styles.translateBadge]}>
                  <Ionicons name="globe" size={12} color={colors.primary} />
                  <Text style={[styles.smartBadgeText, styles.translateBadgeText]}>Auto Hanzi</Text>
                </View>
              </View>
            </View>
            {parsedCards.slice(0, 5).map((card, index) => (
              <View key={index} style={styles.previewCard}>
                {card.externalId && (
                  <Text style={styles.previewId}>#{card.externalId}</Text>
                )}
                <View style={styles.previewContent}>
                  <Text style={styles.previewFront} numberOfLines={1}>{card.front}</Text>
                  <Text style={styles.previewArrow}>→</Text>
                  <Text style={styles.previewPinyin} numberOfLines={1}>{card.back}</Text>
                </View>
              </View>
            ))}
            {parsedCards.length > 5 && (
              <Text style={styles.moreText}>
                ... and {parsedCards.length - 5} more
              </Text>
            )}
          </View>
        )}

        <TouchableOpacity 
          style={[commonStyles.button, parsedCards.length === 0 && styles.buttonDisabled]}
          onPress={handleImport}
          disabled={parsedCards.length === 0}
        >
          <Text style={commonStyles.buttonText}>
            Import {parsedCards.length} Card{parsedCards.length !== 1 ? 's' : ''}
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
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingBox: {
    backgroundColor: colors.surface,
    padding: 32,
    borderRadius: 16,
    alignItems: 'center',
    minWidth: 200,
  },
  loadingText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginTop: 16,
  },
  loadingSubtext: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 4,
  },
  infoBox: {
    flexDirection: 'row',
    backgroundColor: colors.primary + '10',
    padding: 12,
    borderRadius: 10,
    marginBottom: 16,
    alignItems: 'flex-start',
    gap: 10,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  infoHighlight: {
    fontWeight: '600',
    color: colors.text,
  },
  uploadButton: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.border,
    borderStyle: 'dashed',
    backgroundColor: colors.surface,
    marginBottom: 16,
  },
  uploadButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginTop: 12,
  },
  uploadButtonSubtext: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 4,
  },
  previewContainer: {
    backgroundColor: colors.surface,
    borderRadius: 10,
    padding: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  previewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  previewTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: 6,
  },
  smartBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.success + '15',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  smartBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.success,
  },
  translateBadge: {
    backgroundColor: colors.primary + '15',
  },
  translateBadgeText: {
    color: colors.primary,
  },
  previewCard: {
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  previewId: {
    fontSize: 11,
    color: colors.primary,
    fontWeight: '600',
    marginBottom: 2,
  },
  previewContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  previewFront: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
    color: colors.text,
  },
  previewArrow: {
    paddingHorizontal: 8,
    color: colors.textLight,
  },
  previewPinyin: {
    flex: 1,
    fontSize: 14,
    color: colors.primary,
    fontWeight: '500',
  },
  moreText: {
    fontSize: 13,
    color: colors.textLight,
    textAlign: 'center',
    marginTop: 8,
  },
  buttonDisabled: {
    backgroundColor: colors.textLight,
  },
});
