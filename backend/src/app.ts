import express, { Application } from 'express';
import cors from 'cors';
import { authRouter } from './modules/auth/auth.routes';
import { errorHandler } from './middleware/error-handler';
import { eventsRouter } from './modules/events/events.routes';
import { bookingsRouter } from './modules/bookings/bookings.routes';

/**
 * Builds the Express application without starting a server,
 * so tests can exercise it directly with Supertest.
 */
export function createApp(): Application {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  app.use('/api/auth', authRouter);
  app.use('/api/events', eventsRouter);
  app.use('/api/bookings', bookingsRouter);

  // Must be registered last so it catches errors from every route.
  app.use(errorHandler);

  return app;
}
