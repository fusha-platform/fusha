import { plainToInstance, Transform } from 'class-transformer';
import { IsBoolean, IsIn, IsInt, IsString, Matches, Max, Min, validateSync } from 'class-validator';

const toBoolean = ({ value }: { value: unknown }): unknown =>
  value === 'true' ? true : value === 'false' ? false : value;

/** Validated process configuration. Startup fails fast when a value is invalid or missing. */
export class Environment {
  @IsIn(['development', 'test', 'staging', 'production'])
  NODE_ENV!: 'development' | 'test' | 'staging' | 'production';

  @Transform(({ value }: { value: unknown }) => Number(value))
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

  @IsString()
  CORS_ORIGINS!: string;
}

/** Validates raw environment variables. Error messages name the variables, never their values. */
export function validateEnvironment(raw: Record<string, unknown>): Environment {
  const environment = plainToInstance(Environment, {
    PORT: '3000',
    SWAGGER_ENABLED: 'false',
    CORS_ORIGINS: '',
    ...raw,
  });
  const errors = validateSync(environment);
  if (errors.length > 0) {
    const names = errors.map((error) => error.property).join(', ');
    throw new Error(`Invalid environment configuration: ${names}`);
  }
  if (environment.NODE_ENV === 'production' && environment.SWAGGER_ENABLED) {
    throw new Error(
      'Invalid environment configuration: SWAGGER_ENABLED must be false in production',
    );
  }
  return environment;
}

export function corsOrigins(environment: Pick<Environment, 'CORS_ORIGINS'>): string[] {
  return environment.CORS_ORIGINS.split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);
}
