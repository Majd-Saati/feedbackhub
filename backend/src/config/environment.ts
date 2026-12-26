import { plainToInstance, Transform } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsUrl,
  Matches,
  Max,
  Min,
  validateSync,
} from 'class-validator';

export enum NodeEnvironment {
  Development = 'development',
  Test = 'test',
  Production = 'production',
}

/** Settings the API needs to start. Product settings live in the database. */
export class Environment {
  @IsEnum(NodeEnvironment)
  NODE_ENV: NodeEnvironment = NodeEnvironment.Development;

  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(1)
  @Max(65535)
  PORT: number = 3000;

  @Matches(/^postgres(ql)?:\/\/\S+$/, {
    message: 'DATABASE_URL must be a PostgreSQL connection address',
  })
  DATABASE_URL!: string;

  /** The only website allowed to call the API from a browser. */
  @IsUrl({ require_tld: false, require_protocol: true })
  WEB_ORIGIN!: string;

  /** Must match the issuer inside the tokens exactly. */
  @IsUrl({ require_tld: false, require_protocol: true })
  KEYCLOAK_ISSUER_URL!: string;

  /** Defaults to the issuer. Containers may need a different address. */
  @IsUrl({ require_tld: false, require_protocol: true })
  KEYCLOAK_JWKS_URL!: string;

  @IsNotEmpty()
  KEYCLOAK_AUDIENCE: string = 'feedbackhub-api';
}

/** Stops the API at startup when a setting is missing or invalid. */
export function validateEnvironment(
  values: Record<string, unknown>,
): Environment {
  const environment = plainToInstance(Environment, values, {
    exposeDefaultValues: true,
  });
  environment.KEYCLOAK_JWKS_URL ||= `${environment.KEYCLOAK_ISSUER_URL}/protocol/openid-connect/certs`;

  const problems = validateSync(environment).flatMap((error) =>
    Object.values(error.constraints ?? {}),
  );
  if (problems.length > 0) {
    throw new Error(
      `Invalid environment settings:\n- ${problems.join('\n- ')}\nCompare your .env file with .env.example.`,
    );
  }
  return environment;
}
