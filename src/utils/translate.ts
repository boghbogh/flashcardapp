// Google Cloud Translation API utility
import { GOOGLE_TRANSLATE_API_KEY } from '../config/settings';

// Helper to delay between calls
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export async function translateToHanzi(englishText: string): Promise<string> {
  const url = `https://translation.googleapis.com/language/translate/v2?key=${GOOGLE_TRANSLATE_API_KEY}`;
  
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      q: englishText,
      source: 'en',
      target: 'zh-CN',
      format: 'text',
    }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error?.message || 'Translation failed');
  }

  return data.data.translations[0].translatedText;
}

// Translate one at a time with delays to avoid rate limits
export async function batchTranslateToHanzi(englishTexts: string[]): Promise<string[]> {
  if (englishTexts.length === 0) {
    return [];
  }

  const results: string[] = [];
  
  for (let i = 0; i < englishTexts.length; i++) {
    const text = englishTexts[i];
    
    // Add delay between calls (except first one)
    if (i > 0) {
      await delay(500);
    }
    
    const url = `https://translation.googleapis.com/language/translate/v2?key=${GOOGLE_TRANSLATE_API_KEY}`;
    
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        q: text,
        source: 'en',
        target: 'zh-CN',
        format: 'text',
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error?.message || `Translation failed for: ${text}`);
    }

    results.push(data.data.translations[0].translatedText);
  }

  return results;
}
