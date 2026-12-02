import { Router } from 'express';
import { addReview } from '../controllers/review-controller.js';

export function reviewRoutes(store) {
  const router = Router();
  router.post('/movies/:movieId/reviews', addReview(store));
  return router;
}
