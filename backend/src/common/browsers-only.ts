import { HttpStatus } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import { ApiErrorCode } from './errors/api-error.dto';
import { ApiException } from './errors/api.exception';

/**
 * Refuses simple bots and scripts. Every current browser adds `Sec-Fetch-Site`
 * by itself, and code on a page cannot change it. A script can still fake it,
 * so this never replaces sign-in, permissions or limits.
 */
export function browsersOnly(
  request: Request,
  _: Response,
  next: NextFunction,
) {
  if (!request.headers['sec-fetch-site']) {
    throw new ApiException(
      HttpStatus.FORBIDDEN,
      ApiErrorCode.BrowserRequired,
      'Only web browsers can use this API.',
    );
  }
  next();
}
