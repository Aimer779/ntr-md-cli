import pc from 'picocolors';

export interface LoggerOptions {
  silent?: boolean;
}

export interface Logger {
  info(message: string): void;
  success(message: string): void;
  warn(message: string): void;
  error(message: string): void;
}

export function createLogger(options: LoggerOptions = {}): Logger {
  const silent = options.silent ?? false;

  const print = (message: string): void => {
    if (!silent) {
      console.log(message);
    }
  };

  return {
    info(message) {
      print(pc.cyan(message));
    },
    success(message) {
      print(pc.green(message));
    },
    warn(message) {
      print(pc.yellow(message));
    },
    error(message) {
      print(pc.red(message));
    },
  };
}
