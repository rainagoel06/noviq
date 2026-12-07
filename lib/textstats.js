export const splitSentences = (t) => t.replace(/\s+/g, ' ').trim().match(/[^.!?]+[.!?]+|[^.!?]+$/g)?.map((s) => s.trim()) || [];
const syllables = (w) => {
  w = w.toLowerCase().replace(/[^a-z]/g, '');
  if (!w) return 0;
  if (w.length <= 3) return 1;
  return Math.max(1, (w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, '').match(/[aeiouy]{1,2}/g) || []).length);
};
export function textStats(text) {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const sentences = splitSentences(text);
  const wc = words.length, sc = Math.max(1, sentences.length);
  const syl = words.reduce((n, w) => n + syllables(w), 0);
  const flesch = Math.max(0, Math.min(100, Math.round(206.835 - 1.015 * (wc / sc) - 84.6 * (syl / Math.max(1, wc)))));
  const avgWord = words.join('').length / Math.max(1, wc);
  const complexityScore = Math.max(0, Math.min(100, Math.round(100 - flesch * 0.7 + (avgWord - 4.5) * 6)));
  return {
    words: wc, characters: text.length, sentences: sentences.length,
    readingMinutes: Math.max(1, Math.round(wc / 230)),
    readability: flesch,
    readabilityLabel: flesch >= 80 ? 'Very easy' : flesch >= 60 ? 'Easy to read' : flesch >= 40 ? 'Moderate' : flesch >= 25 ? 'Difficult' : 'Very difficult',
    complexity: complexityScore,
    complexityLabel: complexityScore < 35 ? 'Low' : complexityScore < 65 ? 'Medium' : 'High',
    avgSentence: Math.round(wc / sc),
  };
}
