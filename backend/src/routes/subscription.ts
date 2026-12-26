import { Router } from 'express';
import { z } from 'zod';
import { HttpError } from '../middleware/errorHandler.js';
import { requireAuth, type AuthedRequest } from '../middleware/requireAuth.js';
import { verifyAndRecordIap } from '../services/iapUserStore.js';
import { verifySubscription } from '../services/revenueCat.js';
import { publicUser } from '../services/userStore.js';

export const subscriptionRouter = Router();

const bodySchema = z.object({
  appUserId: z.string().min(1),
});

const recordSchema = z.object({
  deviceId: z.string().min(1).max(120),
  requirePremium: z.boolean().optional(),
});

subscriptionRouter.post('/verify', async (req, res, next) => {
  try {
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) {
      throw new HttpError(400, 'Invalid body', parsed.error.flatten());
    }
    const result = await verifySubscription(parsed.data.appUserId);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

/** After IAP purchase/restore: create or update the user row with IAP details. */
subscriptionRouter.post('/record', requireAuth, async (req, res, next) => {
  try {
    const parsed = recordSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new HttpError(400, 'Invalid body', parsed.error.flatten());
    }

    const sessionUser = (req as AuthedRequest).authUser;
    if (!sessionUser) {
      throw new HttpError(401, 'User not found');
    }

    const result = await verifyAndRecordIap({
      deviceId: parsed.data.deviceId,
      sessionUser,
      requirePremium: parsed.data.requirePremium !== false,
    });

    const primary =
      result.users.find((user) => user.id === sessionUser.id) ?? result.users[0];

    res.json({
      ok: true,
      subscription: result.subscription,
      user: primary ? publicUser(primary) : publicUser(sessionUser),
      linkedUserIds: result.users.map((user) => user.id),
    });
  } catch (err) {
    next(err);
  }
});
