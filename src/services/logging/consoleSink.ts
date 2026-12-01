/**
 * Console log sink. The createLogger wrapper applies redaction before
 * this sink sees anything; verbose levels only in debug builds.
 */
import {LogMeta, LogLevel, LogSink} from '../../core/logger';

function format(level: LogLevel, message: string, meta: LogMeta): string {
  const metaText = Object.keys(meta).length > 0 ? ` ${JSON.stringify(meta)}` : '';
  return `[${level.toUpperCase()}] ${message}${metaText}`;
}

export const consoleSink: LogSink = {
  log(level, message, meta) {
    const line = format(level, message, meta);
    if (level === 'error') {
      console.error(line);
    } else if (level === 'warn') {
      console.warn(line);
    } else {
      console.log(line);
    }
  },
};
