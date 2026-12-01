import test from 'node:test';
import assert from 'node:assert/strict';
import {createLogger, LogMeta, LogLevel, redactMeta} from '../../src/core/logger';

interface Entry {
  level: LogLevel;
  message: string;
  meta: Record<string, unknown>;
}

function collectingSink(entries: Entry[]) {
  return {
    log(level: LogLevel, message: string, meta: Record<string, unknown>) {
      entries.push({level, message, meta});
    },
  };
}

test('redactMeta replaces values of sensitive keys', () => {
  const redacted = redactMeta({
    accessToken: 'secret-token',
    Authorization: 'Bearer xyz',
    password: 'hunter2',
    shopId: 'shop-1',
    count: 3,
  });
  assert.equal(redacted.accessToken, '[redacted]');
  assert.equal(redacted.Authorization, '[redacted]');
  assert.equal(redacted.password, '[redacted]');
  assert.equal(redacted.shopId, 'shop-1');
  assert.equal(redacted.count, 3);
});

test('logger filters by minimum level', () => {
  const entries: Entry[] = [];
  const logger = createLogger(collectingSink(entries), 'warn');
  logger.debug('d');
  logger.info('i');
  logger.warn('w');
  logger.error('e');
  assert.deepEqual(
    entries.map(entry => entry.level),
    ['warn', 'error'],
  );
});

test('logger redacts sensitive meta before the sink sees it', () => {
  const entries: Entry[] = [];
  const logger = createLogger(collectingSink(entries), 'debug');
  const meta: LogMeta = {authorization: 'Bearer super-secret', shopId: 'shop-9'};
  logger.info('session restored', meta);
  assert.equal(entries.length, 1);
  assert.equal(entries[0]?.meta.authorization, '[redacted]');
  assert.equal(entries[0]?.meta.shopId, 'shop-9');
});

test('default logger is a safe no-op', () => {
  const logger = createLogger();
  logger.error('does not throw', {password: 'x'});
});
