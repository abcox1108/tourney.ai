import Fastify from 'fastify';
import cors from '@fastify/cors';
import websocket from '@fastify/websocket';
import { eventRoutes } from './routes/events.js';
import { scoringRoutes } from './routes/scoring.js';
import { leaderboardRoutes } from './routes/leaderboard.js';
import { printRoutes } from './routes/print.js';
import { memberRoutes } from './routes/member.js';
import { integrationRoutes } from './routes/integrations.js';

export function buildApp() {
  const app = Fastify({ logger: true });

  app.register(cors, { origin: true });
  app.register(websocket);

  app.register(eventRoutes, { prefix: '/api' });
  app.register(scoringRoutes, { prefix: '/api' });
  app.register(leaderboardRoutes, { prefix: '/api' });
  app.register(printRoutes, { prefix: '/api' });
  app.register(memberRoutes, { prefix: '/api' });
  app.register(integrationRoutes, { prefix: '/api' });

  return app;
}

const port = Number(process.env.API_PORT ?? 4000);

if (process.env.NODE_ENV !== 'test') {
  const app = buildApp();
  app.listen({ host: '0.0.0.0', port }).catch((err) => {
    app.log.error(err);
    process.exit(1);
  });
}
