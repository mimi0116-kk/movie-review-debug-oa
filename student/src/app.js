import express from 'express';
import { createStore } from './store.js';
import { reviewRoutes } from './routes/reviews.js';

export function createApp(seed) {
  const app = express();
  const store = createStore(seed);
  app.locals.store = store;
  app.use(express.json());
  app.use(reviewRoutes(store));
  return app;
}
