import { Router } from 'express';
import { env } from '../config/env.js';
import { getAppConfig } from '../services/configStore.js';

export const configRouter = Router();

configRouter.get('/', async (_req, res, next) => {
  try {
    const config = await getAppConfig();
    res.json({
      ...config,
      // Runtime kill switches (not stored in DB) — for ops + old-app debugging
      exportEnabled: env.exportEnabled,
      exportDisabledMessage: env.exportEnabled
        ? undefined
        : env.exportDisabledMessage,
    });
  } catch (err) {
    next(err);
  }
});
