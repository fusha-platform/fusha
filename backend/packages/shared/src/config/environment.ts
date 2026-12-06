import { plainToInstance, Transform } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Length,
  Matches,
  Max,
  Min,
  validateSync,
} from 'class-validator';

const toBoolean = ({ value }: { value: unknown }): unknown =>
  value === 'true' ? true : value === 'false' ? false : value;
const toNumber = ({ value }: { value: unknown }): unknown => Number(value);

/** Validated process configuration. Startup fails fast when a value is invalid or missing. */
export class Environment {
  @IsIn(['development', 'test', 'staging', 'production'])
  NODE_ENV!: 'development' | 'test' | 'staging' | 'production';

  @Transform(toNumber)
  @IsInt()
  @Min(1)
  @Max(65535)
  PORT!: number;

  @IsString()
  @Matches(/^postgres(ql)?:\/\//, { message: 'DATABASE_URL must be a PostgreSQL connection URL' })
  DATABASE_URL!: string;

  @Transform(toBoolean)
  @IsBoolean()
  SWAGGER_ENABLED!: boolean;

  /**
   * Exact browser origins of the Management Dashboard. Used for CORS and for the exact Origin
   * check on cookie-authenticated Management auth operations (D-A1).
   */
  @IsString()
  CORS_ORIGINS!: string;

  // Authentication (D-A4). Lifetimes are in seconds.
  @IsString()
  AUTH_JWT_ISSUER!: string;

  /** Ed25519 private key, PKCS#8 PEM (`\n` escapes allowed). Required outside development and test. */
  @IsOptional()
  @IsString()
  AUTH_JWT_PRIVATE_KEY?: string;

  @IsString()
  @Matches(/^[A-Za-z0-9._-]{1,64}$/)
  AUTH_JWT_KEY_ID!: string;

  @Transform(toNumber)
  @IsInt()
  @Min(60)
  AUTH_ACCESS_TOKEN_TTL_SECONDS!: number;

  @Transform(toNumber)
  @IsInt()
  @Min(60)
  AUTH_CUSTOMER_REFRESH_IDLE_SECONDS!: number;

  @Transform(toNumber)
  @IsInt()
  @Min(60)
  AUTH_CUSTOMER_REFRESH_ABSOLUTE_SECONDS!: number;

  @Transform(toNumber)
  @IsInt()
  @Min(60)
  AUTH_MANAGEMENT_REFRESH_IDLE_SECONDS!: number;

  @Transform(toNumber)
  @IsInt()
  @Min(60)
  AUTH_MANAGEMENT_REFRESH_ABSOLUTE_SECONDS!: number;

  @Transform(toNumber)
  @IsInt()
  @Min(60)
  AUTH_EMAIL_VERIFICATION_TTL_SECONDS!: number;

  @Transform(toNumber)
  @IsInt()
  @Min(60)
  AUTH_PASSWORD_RESET_TTL_SECONDS!: number;

  /** `Secure` attribute of the Management refresh cookie. Must be true in staging and production. */
  @Transform(toBoolean)
  @IsBoolean()
  MANAGEMENT_COOKIE_SECURE!: boolean;

  /** Base URL of the Management Dashboard, used to build links in authentication emails. */
  @IsString()
  @Matches(/^https?:\/\/[^\s]+$/)
  MANAGEMENT_WEB_URL!: string;

  /** Comma-separated OAuth client ids accepted as the `aud` of Google ID tokens. Empty disables Google sign-in. */
  @IsString()
  GOOGLE_CLIENT_IDS!: string;

  /** Comma-separated Apple client ids (iOS bundle id, web Services id) accepted as the `aud` of Apple identity tokens. Empty disables Sign in with Apple. */
  @IsString()
  APPLE_CLIENT_IDS!: string;

  /** Base of the links in Customer authentication emails: a universal link or app link that opens Customer Mobile. */
  @IsString()
  @Matches(/^https?:\/\/[^\s]+$/)
  CUSTOMER_APP_LINK_URL!: string;

  // Email delivery through the outbox (D-A7). Mailpit locally; the production provider is any SMTP relay.
  @IsString()
  @Matches(/^smtps?:\/\//)
  SMTP_URL!: string;

  @IsString()
  EMAIL_FROM!: string;

  @Transform(toBoolean)
  @IsBoolean()
  OUTBOX_DISPATCHER_ENABLED!: boolean;

  @Transform(toNumber)
  @IsInt()
  @Min(100)
  OUTBOX_POLL_INTERVAL_MS!: number;

  /**
   * AES-256-GCM key for TOTP secrets at rest (ADR-0008): 32 bytes, base64. Required outside
   * development and test. Without it, a process-local key is generated: enrolled factors then stop
   * working when the process restarts.
   */
  @IsOptional()
  @IsString()
  MFA_ENCRYPTION_KEY?: string;

  /** Issuer shown by authenticator apps. */
  @IsString()
  @Length(1, 64)
  MFA_ISSUER!: string;
}

const DEFAULTS: Record<string, string> = {
  PORT: '3000',
  SWAGGER_ENABLED: 'false',
  CORS_ORIGINS: '',
  AUTH_JWT_ISSUER: 'fusha',
  AUTH_JWT_KEY_ID: 'fusha-1',
  AUTH_ACCESS_TOKEN_TTL_SECONDS: '600',
  AUTH_CUSTOMER_REFRESH_IDLE_SECONDS: String(30 * 24 * 3600),
  AUTH_CUSTOMER_REFRESH_ABSOLUTE_SECONDS: String(90 * 24 * 3600),
  AUTH_MANAGEMENT_REFRESH_IDLE_SECONDS: String(12 * 3600),
  AUTH_MANAGEMENT_REFRESH_ABSOLUTE_SECONDS: String(7 * 24 * 3600),
  AUTH_EMAIL_VERIFICATION_TTL_SECONDS: String(24 * 3600),
  AUTH_PASSWORD_RESET_TTL_SECONDS: String(30 * 60),
  MANAGEMENT_COOKIE_SECURE: 'true',
  MANAGEMENT_WEB_URL: 'http://localhost:8080',
  GOOGLE_CLIENT_IDS: '',
  APPLE_CLIENT_IDS: '',
  CUSTOMER_APP_LINK_URL: 'http://localhost:8081',
  SMTP_URL: 'smtp://localhost:1025',
  EMAIL_FROM: 'Fusha <no-reply@fusha.local>',
  OUTBOX_DISPATCHER_ENABLED: 'true',
  OUTBOX_POLL_INTERVAL_MS: '2000',
  MFA_ISSUER: 'Fusha',
};

/** Validates raw environment variables. Error messages name the variables, never their values. */
export function validateEnvironment(raw: Record<string, unknown>): Environment {
  const environment = plainToInstance(Environment, { ...DEFAULTS, ...raw });
  const errors = validateSync(environment);
  if (errors.length > 0) {
    const names = errors.map((error) => error.property).join(', ');
    throw new Error(`Invalid environment configuration: ${names}`);
  }
  const deployed = environment.NODE_ENV === 'production' || environment.NODE_ENV === 'staging';
  const problems = [
    environment.NODE_ENV === 'production' && environment.SWAGGER_ENABLED
      ? 'SWAGGER_ENABLED must be false in production'
      : undefined,
    deployed && !environment.AUTH_JWT_PRIVATE_KEY
      ? 'AUTH_JWT_PRIVATE_KEY is required outside development and test'
      : undefined,
    deployed && !environment.MFA_ENCRYPTION_KEY
      ? 'MFA_ENCRYPTION_KEY is required outside development and test'
      : undefined,
    environment.MFA_ENCRYPTION_KEY !== undefined &&
    Buffer.from(environment.MFA_ENCRYPTION_KEY, 'base64').length !== 32
      ? 'MFA_ENCRYPTION_KEY must be 32 bytes, base64-encoded'
      : undefined,
    deployed && !environment.MANAGEMENT_COOKIE_SECURE
      ? 'MANAGEMENT_COOKIE_SECURE must be true outside development and test'
      : undefined,
    deployed && corsOrigins(environment).some((origin) => !origin.startsWith('https://'))
      ? 'CORS_ORIGINS must use https outside development and test'
      : undefined,
    environment.AUTH_CUSTOMER_REFRESH_IDLE_SECONDS >
      environment.AUTH_CUSTOMER_REFRESH_ABSOLUTE_SECONDS ||
    environment.AUTH_MANAGEMENT_REFRESH_IDLE_SECONDS >
      environment.AUTH_MANAGEMENT_REFRESH_ABSOLUTE_SECONDS
      ? 'refresh idle lifetimes must not exceed absolute lifetimes'
      : undefined,
  ].filter((problem): problem is string => problem !== undefined);
  if (problems.length > 0) {
    throw new Error(`Invalid environment configuration: ${problems.join('; ')}`);
  }
  return environment;
}

export function corsOrigins(environment: Pick<Environment, 'CORS_ORIGINS'>): string[] {
  return splitList(environment.CORS_ORIGINS);
}

export function splitList(value: string): string[] {
  return value
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}
