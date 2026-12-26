import { Router } from 'express';
import { env } from '../config/env.js';
import { getAppConfig } from '../services/configStore.js';
import {
  FREE_EXPORTS_PER_UTC_DAY,
  PREMIUM_EXPORTS_PER_UTC_DAY,
} from '../services/exportQuota.js';
import { isWhatsAppDeliveryAvailable } from '../services/whatsappDelivery.js';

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
      /** Free converts per UTC day. 0 = unlimited. */
      exportFreeDailyLimit: FREE_EXPORTS_PER_UTC_DAY,
      exportPremiumDailyLimit: PREMIUM_EXPORTS_PER_UTC_DAY,
      /** False = a required WhatsApp setting is missing or sending is off. */
      premiumWhatsAppDelivery: isWhatsAppDeliveryAvailable(),
    });
  } catch (err) {
    next(err);
  }
});
