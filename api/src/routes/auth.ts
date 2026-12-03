import { Router } from 'express';
import { env } from '../config/env.js';
import { z } from 'zod';
import { sendApiError } from '../lib/api-errors.js';
import { clearAdminSession, issueAdminSession, requireAdminAuth } from '../middleware/auth.js';
import { clearFailedLoginAttempts, getLoginBlockStatus, registerFailedLoginAttempt } from '../utils/loginThrottle.js';

const loginSchema = z.object({
  password: z.string().min(1),
});

export const authRouter = Router();

authRouter.post('/auth/login', (request, response) => {
  if (env.authMode === 'sso') {
    sendApiError(response, 409, {
      error: 'SSO_ENABLED',
      message: 'Connexion par mot de passe desactivee : utiliser le SSO.',
    });
    return;
  }

  const blockStatus = getLoginBlockStatus(request);
  if (blockStatus.blocked) {
    sendApiError(response, 429, {
      error: 'AUTH_LOCKED',
      message: 'Trop de tentatives. Reessayer plus tard.',
      retryAfterSeconds: blockStatus.retryAfterSeconds,
    });
    return;
  }

  const parsed = loginSchema.safeParse(request.body);

  if (!parsed.success) {
    sendApiError(response, 400, {
      error: 'INVALID_PAYLOAD',
      message: 'Payload login invalide.',
      details: parsed.error.issues,
    });
    return;
  }

  const ok = issueAdminSession(response, parsed.data.password);
  if (!ok) {
    const failedAttemptResult = registerFailedLoginAttempt(request);

    if (failedAttemptResult.blocked) {
      sendApiError(response, 429, {
        error: 'AUTH_LOCKED',
        message: 'Trop de tentatives. Compte bloque 12 heures.',
        retryAfterSeconds: failedAttemptResult.retryAfterSeconds,
      });
      return;
    }

    sendApiError(response, 401, {
      error: 'INVALID_PASSWORD',
      message: 'Mot de passe invalide.',
      remainingAttempts: failedAttemptResult.remainingAttempts,
    });
    return;
  }

  clearFailedLoginAttempts(request);
  response.json({ ok: true, expiresInSeconds: 7 * 24 * 60 * 60 });
});

authRouter.post('/auth/logout', (_request, response) => {
  clearAdminSession(response);
  // In SSO mode the real session lives in Authelia: the client must go there to log out of every app.
  response.json(env.authMode === 'sso' ? { ok: true, redirectUrl: env.ssoLogoutUrl } : { ok: true });
});

authRouter.get('/auth/session', requireAdminAuth, (_request, response) => {
  response.json({ ok: true });
});
