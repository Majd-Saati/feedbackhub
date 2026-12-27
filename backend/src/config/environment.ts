import { plainToInstance, Transform } from 'class-transformer';
import {
  IsBoolean,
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

  /** Refuses requests without the header that browsers add. */
  @Transform(({ value }) => ({ true: true, false: false })[String(value)])
  @IsBoolean({ message: 'BROWSERS_ONLY must be true or false' })
  BROWSERS_ONLY: boolean = true;

  /** Must match the issuer inside the tokens exactly. */
  @IsUrl({ require_tld: false, require_protocol: true })
  KEYCLOAK_ISSUER_URL!: string;

  /** Defaults to the issuer. Containers may need a different address. */
  @IsUrl({ require_tld: false, require_protocol: true })
  KEYCLOAK_INTERNAL_URL!: string;

  @IsNotEmpty()
  KEYCLOAK_AUDIENCE: string = 'feedbackhub-api';

  /** The API's own access to Keycloak, used to check and delete accounts. */
  @IsNotEmpty()
  KEYCLOAK_CLIENT_ID: string = 'feedbackhub-api';

  @IsNotEmpty()
  KEYCLOAK_CLIENT_SECRET!: string;

  @Matches(/^smtps?:\/\/\S+$/, {
    message: 'SMTP_URL must be an SMTP address, like smtp://localhost:1025',
  })
  SMTP_URL!: string;

  /** The sender of every email. */
  @IsNotEmpty()
  MAIL_FROM!: string;
}

/** Stops the API at startup when a setting is missing or invalid. */
export function validateEnvironment(
  values: Record<string, unknown>,
): Environment {
  const environment = plainToInstance(Environment, values, {
    exposeDefaultValues: true,
  });
  environment.KEYCLOAK_INTERNAL_URL ||= environment.KEYCLOAK_ISSUER_URL;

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
