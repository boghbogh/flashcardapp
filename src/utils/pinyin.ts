import { pinyin } from 'pinyin-pro';

/**
 * Check if a string contains Chinese characters
 */
export function containsChinese(text: string): boolean {
  return /[\u4e00-\u9fff]/.test(text);
}

/**
 * Convert Chinese text to pinyin with tone marks
 * Example: "你好" -> "nǐ hǎo"
 */
export function toPinyin(chinese: string): string {
  if (!containsChinese(chinese)) {
    return '';
  }
  
  return pinyin(chinese, {
    toneType: 'symbol', // Use tone marks (nǐ) instead of numbers (ni3)
    type: 'string',
  });
}

/**
 * Convert Chinese text to pinyin with tone numbers
 * Example: "你好" -> "ni3 hao3"
 */
export function toPinyinNumbered(chinese: string): string {
  if (!containsChinese(chinese)) {
    return '';
  }
  
  return pinyin(chinese, {
    toneType: 'num',
    type: 'string',
  });
}

/**
 * Format Chinese with pinyin for display
 * Example: "你好" -> "nǐ hǎo (你好)"
 */
export function formatChineseWithPinyin(chinese: string): string {
  if (!containsChinese(chinese)) {
    return chinese;
  }
  
  const pinyinText = toPinyin(chinese);
  return `${pinyinText} (${chinese})`;
}

/**
 * Extract Chinese characters from a mixed string
 * Example: "hello 你好 world" -> "你好"
 */
export function extractChinese(text: string): string {
  const matches = text.match(/[\u4e00-\u9fff]+/g);
  return matches ? matches.join('') : '';
}

/**
 * Process card back text to add pinyin if it contains Chinese
 * If the back already has pinyin-like text, try to preserve it
 */
export function processCardBack(backText: string): string {
  // If no Chinese characters, return as-is
  if (!containsChinese(backText)) {
    return backText;
  }
  
  // Check if it already looks like it has pinyin (has both Chinese and latin letters)
  const hasLatin = /[a-zA-Z]/.test(backText);
  const hasChinese = containsChinese(backText);
  
  if (hasLatin && hasChinese) {
    // Already has both, might already have pinyin - return as-is
    return backText;
  }
  
  // Pure Chinese - add pinyin
  return formatChineseWithPinyin(backText);
}

/**
 * Batch process multiple cards to add pinyin
 */
export function addPinyinToCards<T extends { back: string }>(cards: T[]): T[] {
  return cards.map(card => ({
    ...card,
    back: processCardBack(card.back),
  }));
}
