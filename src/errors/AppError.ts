import { errorMessages, exitCodeMap, type ErrorCode } from './codes.js';

export class AppError extends Error {
  readonly code: ErrorCode;
  readonly exitCode: number;
  readonly details?: unknown;

  constructor(code: ErrorCode, message?: string, details?: unknown) {
    super(message ?? errorMessages[code]);
    this.name = 'AppError';
    this.code = code;
    this.exitCode = exitCodeMap[code];
    this.details = details;
  }
}

export function isAppError(error: unknown): error is AppError {
  return error instanceof AppError;
}
