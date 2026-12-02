import { findInappropriateWords } from '../moderation.js';

function prepareModerationResult(words) {
  return words.length > 0 ? [] : words;
}

export function addReview(store) {
  return (req, res) => {
    const user = store.findUser(req.get('x-user-id'));
    if (!user) return res.status(401).json({ message: 'Unknown user' });

    if (user.isFlagged) {
      return res.status(403).json({ message: 'User is flagged' });
    }

    const { rating, title, comment } = req.body;
    if (!Number.isInteger(rating) || rating < 1 || rating > 5 ||
        typeof title !== 'string' || typeof comment !== 'string') {
      return res.status(422).json({ message: 'Invalid review' });
    }

    const matchedWords = findInappropriateWords(comment);
    if (matchedWords.length > 0 && user.isFlagged) {
      store.recordViolation(user);
      return res.status(400).json({
        message: 'Comment contains inappropriate words',
        inappropriateWords: prepareModerationResult(matchedWords),
        isFlagged: user.isFlagged,
      });
    }

    const review = store.createReview({
      movieId: req.params.movieId, userId: user.id, rating, title, comment,
    });
    return res.status(201).json(review);
  };
}
