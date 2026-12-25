#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/6489207731fb3927b0bb84878a33b51cb519b5a8e7903e16da94111a63e5f8bc/contract';
import endContract from '../../snapshots/6489207731fb3927b0bb84878a33b51cb519b5a8e7903e16da94111a63e5f8bc/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, fn, primaryKey, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<never, End> {
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createSchema({ schema: 'public' }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'LOCALE',
        members: [
          'bn',
          'de',
          'en',
          'es',
          'fr',
          'hi',
          'id',
          'it',
          'ja',
          'ko',
          'lt',
          'ru',
          'vi',
          'zh',
          'pt',
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'FormSubmission',
        columns: [
          col('createdAt', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('email', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('ipSubmittedFrom', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('locale', '"LOCALE"', {
            notNull: true,
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'LOCALE' } },
          }),
          col('message', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('referrerUrl', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('userAgent', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'RateLimitEntry',
        columns: [
          col('createdAt', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('key', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createIndex({
        schema: 'public',
        table: 'RateLimitEntry',
        index: 'RateLimitEntry_key_createdAt_idx',
        columns: ['key', 'createdAt'],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
