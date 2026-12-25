import 'dotenv/config';
import { spawn } from 'node:child_process';
import { join, resolve } from 'node:path';
import express, { type Express } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import petsRoutes from './routes/pets.routes';
import aiRoutes from './routes/ai.routes';
import conversationRoutes from './routes/conversation.routes';
import usersRoutes from './routes/users.routes';
import { errorHandler } from './middleware/error-handler.middleware';
import { CORS_ORIGIN, NODE_ENV, PORT, parseCorsOrigin } from './config/config';

export function createApp(): Express {
  const app: Express = express();

  // Security headers
  app.use(helmet());

  // CORS configuration
  app.use(
    cors({
      origin: parseCorsOrigin(CORS_ORIGIN, NODE_ENV),
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    })
  );

  // Body parser middleware
  app.use(express.json());

  // Rate limiting on pet creation endpoint
  const createPetLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    limit: 20,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: {
      success: false,
      error: 'Too many requests, please try again later.',
    },
  });
  app.post('/api/pets', createPetLimiter);

  // Routes
  app.use('/api/pets', petsRoutes);
  app.use('/api/ai', aiRoutes);
  app.use('/api/conversations', conversationRoutes);
  app.use('/api/users', usersRoutes);

  // Error handling middleware (must be last)
  app.use(errorHandler);

  return app;
}

const app = createApp();

if (require.main === module) {
  const pythonCommand = process.env.AI_AGENT_PYTHON || (process.platform === 'win32' ? 'python' : 'python3');
  const pythonEnv = process.env.AI_AGENT_VENV;
  const command = pythonEnv ? resolve(process.cwd(), pythonEnv, process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python') : pythonCommand;
  const agentUrl = process.env.AI_AGENT_SERVICE_URL || `http://127.0.0.1:${process.env.AI_AGENT_PORT || '8011'}`;
  let agents: ReturnType<typeof spawn> | undefined;
  let workerSpawnError: string | undefined;

  void (async () => {
    const workerIsReady = async (): Promise<boolean> => {
      try {
        const response = await fetch(`${agentUrl}/health`, { signal: AbortSignal.timeout(1000) });
        return response.ok;
      } catch { return false; }
    };
    if (!await workerIsReady()) {
      const workerArgs = ['-m', 'uvicorn', 'main:app', '--host', '127.0.0.1', '--port', process.env.AI_AGENT_PORT || '8011'];
      if (NODE_ENV !== 'production') workerArgs.push('--reload', '--reload-dir', '.');
      agents = spawn(command, workerArgs, {
        cwd: join(process.cwd(), 'ai-agents'), env: process.env, stdio: 'inherit',
      });
      agents.once('error', error => { workerSpawnError = error.message; });
      const deadline = Date.now() + 60_000;
      while (Date.now() < deadline) {
        if (workerSpawnError) throw new Error(`Could not start Python worker: ${workerSpawnError}`);
        if (agents.exitCode !== null) throw new Error(`CrewAI worker exited with code ${agents.exitCode}`);
        if (agents.signalCode !== null) throw new Error(`CrewAI worker stopped with signal ${agents.signalCode}`);
        if (await workerIsReady()) break;
        await new Promise(resolve => setTimeout(resolve, 250));
      }
      if (Date.now() >= deadline) throw new Error('CrewAI worker did not become ready within 60 seconds');
    }
    const server = app.listen(PORT, () => console.log(`Server is running on port ${PORT}`));
    const shutdown = () => { server.close(); agents?.kill(); };
    process.once('SIGINT', shutdown);
    process.once('SIGTERM', shutdown);
  })().catch(error => {
    console.error(`[CrewAI] Startup failed: ${error instanceof Error ? error.message : String(error)}`);
    agents?.kill();
    process.exitCode = 1;
  });
}

export default app;

