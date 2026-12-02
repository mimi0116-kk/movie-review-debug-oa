const wordList = ['spamword', 'badword'];

export function findInappropriateWords(comment) {
  return wordList.filter(word => new RegExp(`\\b${word}\\b`, 'i').test(comment));
}
