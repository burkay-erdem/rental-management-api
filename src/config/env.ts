export interface AppConfig {
  port: number;
  mongoUri: string;
  jwtSecret: string;
  jwtExpiresIn: string;
  overdueGraceDays: number;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const required = ['MONGO_URI', 'JWT_SECRET'] as const;
  const missing = required.filter((k) => !env[k]);
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }
  if ((env.JWT_SECRET ?? '').length < 32) {
    throw new Error('JWT_SECRET must be at least 32 characters long');
  }
  return {
    port: Number(env.PORT ?? 3000),
    mongoUri: env.MONGO_URI!,
    jwtSecret: env.JWT_SECRET!,
    jwtExpiresIn: env.JWT_EXPIRES_IN ?? '1d',
    overdueGraceDays: Number(env.OVERDUE_GRACE_DAYS ?? 5),
  };
}
