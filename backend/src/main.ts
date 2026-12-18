import { NestFactory } from '@nestjs/core';
import type { Express, Request, Response } from 'express';
import { AppModule } from './app.module.js';
import { configureApp } from './app.setup.js';

let cachedExpressApp: Express | null = null;
let bootstrapPromise: Promise<Express> | null = null;

async function getServer(): Promise<Express> {
  if (cachedExpressApp) {
    return cachedExpressApp;
  }
  if (!bootstrapPromise) {
    bootstrapPromise = (async () => {
      const app = await NestFactory.create(AppModule, { bodyParser: false });
      configureApp(app);
      await app.init();
      const expressInstance = app.getHttpAdapter().getInstance() as Express;
      cachedExpressApp = expressInstance;
      return expressInstance;
    })().catch((error: unknown) => {
      bootstrapPromise = null;
      console.error('[Vercel Bootstrap Error]', error);
      throw error;
    });
  }
  return bootstrapPromise;
}

export default async function handler(
  req: Request,
  res: Response,
): Promise<void> {
  const server = await getServer();
  await new Promise<void>((resolve, reject) => {
    res.once('finish', resolve);
    res.once('close', resolve);
    res.once('error', reject);
    server(req, res);
  });
}

if (!process.env.VERCEL) {
  const port = process.env.PORT ?? 3000;
  NestFactory.create(AppModule, { bodyParser: false })
    .then(async (app) => {
      configureApp(app);
      await app.listen(port);
      console.log(`Backend NestJS running on http://localhost:${port}/api`);
    })
    .catch((error: unknown) => {
      console.error('Failed to start Backend NestJS:', error);
      process.exit(1);
    });
}
