import { validateEnvironment } from './environment';

describe('validateEnvironment', () => {
  const valid = {
    DATABASE_URL: 'postgresql://user:password@localhost:5432/app',
    WEB_ORIGIN: 'http://localhost:4200',
  };

  it('applies defaults and converts the port to a number', () => {
    expect(validateEnvironment(valid)).toMatchObject({
      NODE_ENV: 'development',
      PORT: 3000,
    });
    expect(validateEnvironment({ ...valid, PORT: '8081' }).PORT).toBe(8081);
  });

  it('names every missing setting', () => {
    expect(() => validateEnvironment({})).toThrow(
      /DATABASE_URL[\s\S]*WEB_ORIGIN/,
    );
  });

  it('rejects an invalid port', () => {
    expect(() => validateEnvironment({ ...valid, PORT: 'abc' })).toThrow(
      /PORT/,
    );
  });
});
