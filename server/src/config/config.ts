export const PORT = process.env.PORT ? Number(process.env.PORT) : 3000;
export const NODE_ENV = process.env.NODE_ENV || 'development';
export const CORS_ORIGIN = process.env.CORS_ORIGIN;

export const GOOGLE_APPLICATION_CREDENTIALS = process.env.GOOGLE_APPLICATION_CREDENTIALS;
export const FIREBASE_STORAGE_BUCKET = process.env.FIREBASE_STORAGE_BUCKET;

export function parseCorsOrigin(
  corsOriginEnv: string | undefined,
  nodeEnv: string = NODE_ENV
): string | string[] | boolean {
  if (corsOriginEnv && corsOriginEnv.trim().length > 0) {
    const origins = corsOriginEnv
      .split(',')
      .map(origin => origin.trim())
      .filter(origin => origin.length > 0);

    if (origins.includes('*')) {
      return '*';
    }
    if (origins.length === 1) {
      return origins[0];
    }
    if (origins.length > 1) {
      return origins;
    }
  }

  return nodeEnv === 'production' ? false : '*';
}

// Validate deployment configuration before opening the listener.
if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) {
  throw new Error('PORT must be an integer between 1 and 65535');
}

if (!FIREBASE_STORAGE_BUCKET) {
  console.warn('[Config] FIREBASE_STORAGE_BUCKET is not set');
}

if (NODE_ENV === 'production') {
  if (!CORS_ORIGIN?.trim()) throw new Error('CORS_ORIGIN must list the frontend origin in production');
  if (CORS_ORIGIN.split(',').some(origin => origin.trim() === '*')) throw new Error('CORS_ORIGIN cannot use a wildcard in production');
  if (!FIREBASE_STORAGE_BUCKET?.trim()) throw new Error('FIREBASE_STORAGE_BUCKET is required in production');
  if (!process.env.GEMINI_API_KEY?.trim()) console.warn('[Config] GEMINI_API_KEY is not set; AI agents will be unavailable');
}