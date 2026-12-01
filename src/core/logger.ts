/**
 * Leveled logger with sensitive-field redaction.
 *
 * Framework-free: the React Native adapter (installed in Phase 3) supplies a
 * sink bound to `console` and release gating. Logs must never contain
 * credentials: keys matching the redaction pattern are replaced before the
 * sink sees them.
 */

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export interface LogMeta {
  readonly [key: string]: unknown;
}

export interface LogSink {
  log(level: LogLevel, message: string, meta: LogMeta): void;
}

const LEVEL_ORDER: Record<LogLevel, number> = {debug: 0, info: 1, warn: 2, error: 3};

const REDACTION_PATTERN = /(token|authorization|password|secret|credential|api[-_]?key)/i;
const REDACTED = '[redacted]';

export function redactMeta(meta: LogMeta): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(meta)) {
    out[key] = REDACTION_PATTERN.test(key) ? REDACTED : value;
  }
  return out;
}

/** Sink that discards everything; used as the default in pure contexts. */
export const nullSink: LogSink = {
  log() {
    // no-op
  },
};

export interface Logger {
  debug(message: string, meta?: LogMeta): void;
  info(message: string, meta?: LogMeta): void;
  warn(message: string, meta?: LogMeta): void;
  error(message: string, meta?: LogMeta): void;
}

export function createLogger(sink: LogSink = nullSink, minLevel: LogLevel = 'info'): Logger {
  const shouldLog = (level: LogLevel): boolean => LEVEL_ORDER[level] >= LEVEL_ORDER[minLevel];
  const emit = (level: LogLevel, message: string, meta?: LogMeta): void => {
    if (!shouldLog(level)) {
      return;
    }
    sink.log(level, message, meta ? redactMeta(meta) : {});
  };
  return {
    debug: (message, meta) => emit('debug', message, meta),
    info: (message, meta) => emit('info', message, meta),
    warn: (message, meta) => emit('warn', message, meta),
    error: (message, meta) => emit('error', message, meta),
  };
}
