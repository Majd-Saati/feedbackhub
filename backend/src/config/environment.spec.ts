import { validateEnvironment } from './environment';

describe('validateEnvironment', () => {
  const valid = {
    DATABASE_URL: 'postgresql://user:password@localhost:5432/app',
    WEB_ORIGIN: 'http://localhost:4200',
    KEYCLOAK_ISSUER_URL: 'http://localhost:8080/realms/feedbackhub',
  };

  it('applies defaults and converts the port to a number', () => {
    expect(validateEnvironment(valid)).toMatchObject({
      NODE_ENV: 'development',
      PORT: 3000,
    });
    expect(validateEnvironment({ ...valid, PORT: '8081' }).PORT).toBe(8081);
  });

  it('derives the key address from the issuer unless it is set', () => {
    expect(validateEnvironment(valid).KEYCLOAK_JWKS_URL).toBe(
      'http://localhost:8080/realms/feedbackhub/protocol/openid-connect/certs',
    );
    const KEYCLOAK_JWKS_URL = 'http://keycloak:8080/certs';
    expect(
      validateEnvironment({ ...valid, KEYCLOAK_JWKS_URL }).KEYCLOAK_JWKS_URL,
    ).toBe(KEYCLOAK_JWKS_URL);
  });

  it('names every missing setting', () => {
    expect(() => validateEnvironment({})).toThrow(
      /DATABASE_URL[\s\S]*WEB_ORIGIN[\s\S]*KEYCLOAK_ISSUER_URL/,
    );
  });

  it('rejects an invalid port', () => {
    expect(() => validateEnvironment({ ...valid, PORT: 'abc' })).toThrow(
      /PORT/,
    );
  });
});
