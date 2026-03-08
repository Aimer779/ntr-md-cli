export const ERROR_CODES = {
  INVALID_ARGUMENT: 'INVALID_ARGUMENT',
  MISSING_REQUIRED_OPTION: 'MISSING_REQUIRED_OPTION',
  CONFIG_NOT_FOUND: 'CONFIG_NOT_FOUND',
  CONFIG_VALIDATION_ERROR: 'CONFIG_VALIDATION_ERROR',
  DIR_NOT_FOUND: 'DIR_NOT_FOUND',
  FILE_WRITE_ERROR: 'FILE_WRITE_ERROR',
  FILE_DELETE_ERROR: 'FILE_DELETE_ERROR',
  TEMPLATE_NOT_FOUND: 'TEMPLATE_NOT_FOUND',
  GIT_NOT_DETECTED: 'GIT_NOT_DETECTED',
  OVERWRITE_CONFLICT: 'OVERWRITE_CONFLICT',
  NO_FILES_FOUND: 'NO_FILES_FOUND',
  PARTIAL_FAILURE: 'PARTIAL_FAILURE',
  OPERATION_ABORTED: 'OPERATION_ABORTED',
} as const;

export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];

export const errorMessages: Record<ErrorCode, string> = {
  INVALID_ARGUMENT: 'Invalid command arguments.',
  MISSING_REQUIRED_OPTION: 'A required option is missing.',
  CONFIG_NOT_FOUND: 'Configuration file was not found.',
  CONFIG_VALIDATION_ERROR: 'Configuration file validation failed.',
  DIR_NOT_FOUND: 'The working directory does not exist.',
  FILE_WRITE_ERROR: 'Failed to write a file.',
  FILE_DELETE_ERROR: 'Failed to delete a file.',
  TEMPLATE_NOT_FOUND: 'Template file was not found.',
  GIT_NOT_DETECTED: 'Current directory is not inside a Git repository.',
  OVERWRITE_CONFLICT: 'Dangerous operations require explicit confirmation.',
  NO_FILES_FOUND: 'No matching CLAUDE.md or AGENTS.md files were found.',
  PARTIAL_FAILURE: 'Some planned operations failed.',
  OPERATION_ABORTED: 'Operation was aborted.',
};

export const exitCodeMap: Record<ErrorCode, number> = {
  INVALID_ARGUMENT: 1,
  MISSING_REQUIRED_OPTION: 1,
  CONFIG_NOT_FOUND: 2,
  CONFIG_VALIDATION_ERROR: 2,
  DIR_NOT_FOUND: 3,
  FILE_WRITE_ERROR: 3,
  FILE_DELETE_ERROR: 3,
  TEMPLATE_NOT_FOUND: 3,
  GIT_NOT_DETECTED: 4,
  OVERWRITE_CONFLICT: 4,
  NO_FILES_FOUND: 5,
  PARTIAL_FAILURE: 5,
  OPERATION_ABORTED: 5,
};
