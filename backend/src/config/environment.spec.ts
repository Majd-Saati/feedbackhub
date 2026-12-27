import { validateEnvironment } from './environment';

describe('validateEnvironment', () => {
  const valid = {
    DATABASE_URL: 'postgresql://user:password@localhost:5432/app',
    WEB_ORIGIN: 'http://localhost:4200',
    KEYCLOAK_ISSUER_URL: 'http://localhost:8080/realms/feedbackhub',
    KEYCLOAK_CLIENT_SECRET: 'secret',
    SMTP_URL: 'smtp://localhost:1025',
    MAIL_FROM: 'no-reply@app.test',
  };

  it('applies defaults and converts the port to a number', () => {
    expect(validateEnvironment(valid)).toMatchObject({
      NODE_ENV: 'development',
      PORT: 3000,
    });
    expect(validateEnvironment({ ...valid, PORT: '8081' }).PORT).toBe(8081);
  });

  it('reaches Keycloak through the issuer unless told otherwise', () => {
    const { KEYCLOAK_INTERNAL_URL } = validateEnvironment(valid);
    expect(KEYCLOAK_INTERNAL_URL).toBe(valid.KEYCLOAK_ISSUER_URL);

    const internal = { KEYCLOAK_INTERNAL_URL: 'http://keycloak:8080/realms/a' };
    expect(validateEnvironment({ ...valid, ...internal })).toMatchObject(
      internal,
    );
  });

  it('names every missing setting', () => {
    expect(() => validateEnvironment({})).toThrow(
      /DATABASE_URL[\s\S]*WEB_ORIGIN[\s\S]*KEYCLOAK_ISSUER_URL[\s\S]*KEYCLOAK_CLIENT_SECRET[\s\S]*SMTP_URL[\s\S]*MAIL_FROM/,
    );
  });

  it('accepts only browsers unless told otherwise', () => {
    expect(validateEnvironment(valid).BROWSERS_ONLY).toBe(true);
    const read = (value: string) =>
      validateEnvironment({ ...valid, BROWSERS_ONLY: value }).BROWSERS_ONLY;
    expect(read('true')).toBe(true);
    expect(read('false')).toBe(false);
    expect(() => read('no')).toThrow(/BROWSERS_ONLY must be true or false/);
  });

  it('rejects an invalid port', () => {
    expect(() => validateEnvironment({ ...valid, PORT: 'abc' })).toThrow(
      /PORT/,
    );
  });
});
