import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddIdempotencyKeysTable1793836800002 implements MigrationInterface {
  name = 'AddIdempotencyKeysTable1793836800002';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS idempotency_keys (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        key VARCHAR(255) UNIQUE NOT NULL,
        order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
        created_at TIMESTAMPTZ DEFAULT NOW()
      )
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS idx_idempotency_keys_key ON idempotency_keys(key)
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS idx_idempotency_keys_order_id ON idempotency_keys(order_id)
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS idx_idempotency_keys_order_id`);
    await queryRunner.query(`DROP INDEX IF EXISTS idx_idempotency_keys_key`);
    await queryRunner.query(`DROP TABLE IF EXISTS idempotency_keys`);
  }
}