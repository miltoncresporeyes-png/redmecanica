
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { config } from './config/index.js';

import authRoutes from './routes/auth.js';
import { globalLimiter, authLimiter } from './middlewares/rateLimiter.js';
import monitoringRoutes from './routes/monitoring.js';

import { prisma } from './db.js';
import jobsRoutes from './routes/jobs.js';
import servicesRoutes from './routes/services.js';
import usersRoutes from './routes/users.js';
import providersRoutes from './routes/providers.js';
import adminRoutes from './routes/admin.js';
import quotesRoutes from './routes/quotes.js';
import paymentsRoutes from './routes/payments.js';
import categoriesRoutes from './routes/categories.js';
import zonesRoutes from './routes/zones.js';
import availabilityRoutes from './routes/availability.js';
import notificationsRoutes from './routes/notifications.js';
import conversationsRoutes from './routes/conversations.js';
import geolocationRoutes from './routes/geolocation.js';
import mapsRoutes from './routes/maps.js';
import subscriptionsRoutes from './routes/subscriptions.js';
import contactRoutes from './routes/contact.js';
import mcpRoutes from './routes/mcp.js';
import coverageRoutes from './routes/coverage.js';

import { requestIdMiddleware, securityHeadersMiddleware } from './middlewares/securityHeaders.js';
import { errorHandler } from './middlewares/errorHandler.js';
import { requireAuth, requireRole } from './middlewares/requireAuth.js';

const app = express();

// Express app runs behind a reverse proxy (nginx/gateway). Trust proxy hops
// so req.ip uses the real client IP from X-Forwarded-For instead of the proxy.
// Required for express-rate-limit to correctly identify users in production.
app.set('trust proxy', process.env.NODE_ENV === 'production' ? 1 : false);

// Health Check Endpoints (placed BEFORE CORS, RateLimiter & security headers to ensure health probes always succeed)
app.get(['/', '/health', '/api/health'], (_req, res) => {
  res.status(200).json({ status: 'ok', service: 'redmecanica-backend', timestamp: new Date().toISOString() });
});

// Middleware para descartar de inmediato escáneres de WordPress / exploits comunes
// Previene ejecución innecesaria de middlewares, parsing o procesamiento en la API / aplicación
app.use((req, res, next) => {
  const url = req.originalUrl || req.url;
  if (/(?:wp-admin|wp-login|wp-content|wp-includes|xmlrpc\.php|install\.php|\.env|\.git|phpmyadmin)/i.test(url)) {
    return res.status(404).end();
  }
  next();
});

// STARTUP VALIDATION of critical env vars
if (config.env === 'production' && process.env.SMTP_DEBUG === 'true') {
  throw new Error('SMTP_DEBUG must not be true in production; set it to false or remove it.');
}
if (config.env === 'test') {
  throw new Error('NODE_ENV must not be "test" in this configuration; use "development" or "production".');
}
if (config.jwt.accessSecret.length < 32) {
  throw new Error('ACCESS_TOKEN_SECRET must be at least 32 characters long for adequate security.');
}
if (config.jwt.refreshSecret.length < 32) {
  throw new Error('REFRESH_TOKEN_SECRET must be at least 32 characters long for adequate security.');
}

app.get('/api', (_req, res) => {
  res.status(200).json({ status: 'ok', service: 'api', timestamp: new Date().toISOString() });
});

app.get('/api/commit-hash', (_req, res) => {
  res.status(200).json({ commit: 'F58B299_ENTRYPOINT_FIX_V2' });
});

app.get('/api/test-smtp', async (_req, res) => {
  const nodemailer = await import('nodemailer');
  const host = process.env.SMTP_HOST || "smtp.hostinger.com";
  const user = process.env.SMTP_USER || "contacto@redmecanica.cl";
  const pass = process.env.SMTP_PASS;

  const results: any = {};

  // Test port 465
  try {
    const transporter465 = nodemailer.default.createTransport({
      host,
      port: 465,
      secure: true,
      auth: { user, pass },
      tls: { rejectUnauthorized: false },
      family: 4,
      connectionTimeout: 4000,
      greetingTimeout: 4000,
      socketTimeout: 4000
    } as any);
    await transporter465.verify();
    results.port465 = { success: true, message: 'Connected successfully' };
  } catch (error: any) {
    results.port465 = { success: false, error: error.message, code: error.code };
  }

  // Test port 587
  try {
    const transporter587 = nodemailer.default.createTransport({
      host,
      port: 587,
      secure: false,
      requireTLS: true,
      auth: { user, pass },
      tls: { rejectUnauthorized: false },
      family: 4,
      connectionTimeout: 4000,
      greetingTimeout: 4000,
      socketTimeout: 4000
    } as any);
    await transporter587.verify();
    results.port587 = { success: true, message: 'Connected successfully' };
  } catch (error: any) {
    results.port587 = { success: false, error: error.message, code: error.code };
  }

  // Test Resend
  if (process.env.RESEND_API_KEY) {
    try {
      const { Resend } = await import('resend');
      const resendObj = new Resend(process.env.RESEND_API_KEY);
      const testSend = await resendObj.emails.send({
        from: `"RedMecánica Diagnostic" <onboarding@resend.dev>`,
        to: [user], // send a test to the admin email
        subject: 'Diagnóstico de Conexión Resend - RedMecánica',
        html: '<p>Este es un correo automático de diagnóstico enviado desde la app en Railway.</p>'
      });
      if (testSend.error) {
        results.resend = { success: false, error: testSend.error.message };
      } else {
        results.resend = { success: true, message: 'Email sent successfully', id: testSend.data?.id };
      }
    } catch (resendError: any) {
      results.resend = { success: false, error: resendError.message };
    }
  } else {
    results.resend = { success: false, error: 'RESEND_API_KEY environment variable not configured' };
  }

  res.json({
    host,
    user,
    hasPass: !!pass,
    passLength: pass ? pass.length : 0,
    hasResendKey: !!process.env.RESEND_API_KEY,
    resendKeyLength: process.env.RESEND_API_KEY ? process.env.RESEND_API_KEY.length : 0,
    results
  });
});




const defaultFrontendOrigins = [
  'https://redmecanica.cl',
  'https://www.redmecanica.cl',
  'http://localhost:5173',
  'http://localhost:3000',
];

const configuredOrigins = (process.env.FRONTEND_URL || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const allowedOrigins = Array.from(
  new Set([...defaultFrontendOrigins, ...configuredOrigins].map((origin) => origin.replace(/\/$/, '')))
);

const isAllowedLocalOrigin = (origin: string) => /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);

const corsOptions = {
  origin: (origin: string | undefined, callback: (error: Error | null, allow?: boolean) => void) => {
    const normalizedOrigin = origin?.replace(/\/$/, '');
    if (!normalizedOrigin || allowedOrigins.includes(normalizedOrigin) || isAllowedLocalOrigin(normalizedOrigin)) {
      callback(null, true);
      return;
    }

    callback(null, false);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};

app.use(cors(corsOptions));
app.use(helmet());
app.use(securityHeadersMiddleware);
app.use(globalLimiter);

// Documentos de verificacion (cedula, antecedentes): llegan como data URL. El parser global limita a 1 MB, lo que
// rechazaba (413) cualquier foto normal; esta ruta admite hasta 8 MB y debe ir ANTES del parser global.
app.use('/api/providers/me/documents', express.json({ limit: '8mb' }));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(cookieParser());

app.use(requestIdMiddleware);

// Mount Routes
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/jobs', jobsRoutes);
app.use('/api/services', servicesRoutes);
app.use('/api/users', usersRoutes);

// Named static routes BEFORE the dynamic /:id router to avoid param capture
app.use('/api/providers', providersRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/monitoring', monitoringRoutes);
app.use('/api/quotes', quotesRoutes);
app.use('/api/payments', paymentsRoutes);
app.use('/api/categories', categoriesRoutes);
app.use('/api/zones', zonesRoutes);
app.use('/api/availability', availabilityRoutes);
app.use('/api/notifications', notificationsRoutes);
app.use('/api/conversations', conversationsRoutes);
app.use('/api/geo', geolocationRoutes);
app.use('/api/maps', mapsRoutes);
app.use('/api/subscriptions', subscriptionsRoutes);
app.use('/api/coverage', coverageRoutes);
app.use('/api/contact', contactRoutes);
app.use('/mcp', mcpRoutes);

// Protected endpoint to view launch leads
app.get('/api/public/launch-leads', requireAuth, requireRole(['ADMIN', 'SUPER_ADMIN']), async (req, res) => {
  try {
    const { prisma } = await import('./db.js');
    const leads = await prisma.launchLead.findMany({
      orderBy: { createdAt: 'desc' }
    });
    res.json({ leads, total: leads.length });
  } catch (error) {
    res.status(500).json({ error: 'Error fetching leads' });
  }
});

// Error Handler
app.use(errorHandler);

export default app;
