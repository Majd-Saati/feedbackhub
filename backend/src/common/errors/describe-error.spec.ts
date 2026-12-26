import { Prisma } from '../../generated/prisma/client';
import { describeError } from './describe-error';

describe('describeError', () => {
  it('keeps values from a failed query out of the logs', () => {
    const error = new Prisma.PrismaClientKnownRequestError(
      'Invalid query: { email: "person@app.test" }',
      { code: 'P2010', clientVersion: '7' },
    );
    const text = describeError(error);
    expect(text).not.toContain('person@app.test');
    expect(text).toContain('PrismaClientKnownRequestError P2010\n    at ');
  });

  it('keeps the message of other errors', () => {
    expect(describeError(new Error('No default status'))).toContain(
      'No default status',
    );
    expect(describeError('plain text')).toBe('plain text');
  });
});
