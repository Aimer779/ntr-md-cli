import { AppError, isAppError } from './AppError.js';
import { ERROR_CODES } from './codes.js';
import type { ErrorPayload } from '../types/operations.js';

export function toErrorPayload(error: unknown): ErrorPayload {
  if (isAppError(error)) {
    return {
      code: error.code,
      exitCode: error.exitCode,
      message: error.message,
    };
  }

  const fallback = new AppError(
    ERROR_CODES.INVALID_ARGUMENT,
    error instanceof Error ? error.message : 'Unknown error.',
  );

  return {
    code: fallback.code,
    exitCode: fallback.exitCode,
    message: fallback.message,
  };
}

export function getExitCode(error: unknown): number {
  return toErrorPayload(error).exitCode;
}
