import { MigrationInterface, QueryRunner } from 'typeorm';

export class BaselineMigrations1793836800003 implements MigrationInterface {
  name = 'BaselineMigrations1793836800003';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // The purpose of this migration is to mark existing migrations as "run"
    // without executing them, and to create the new objects we need (sequence + idempotency table).

    // First, ensure migrations table exists
    const migrationsTableExists = await queryRunner.query(
      `SELECT EXISTS (
        SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'migrations'
      )`,
    );
    if (!migrationsTableExists[0]?.exists) {
      await queryRunner.query(
        `CREATE TABLE "migrations" (
          "id" SERIAL NOT NULL,
          "timestamp" BIGINT NOT NULL,
          "name" character varying NOT NULL,
          CONSTRAINT "PK_8c82d7f963be14f76125f0f7604" PRIMARY KEY ("id")
        )`,
      );
    }

    // Insert records for migrations that were already applied (before this baseline)
    // Wrap each in try-catch to handle duplicates individually
    const existingMigrations = [
      { timestamp: 1789718923381, name: 'InitialSchema1789718923381' },
      { timestamp: 1789718923382, name: 'AddImagePublicIdToMenuItem1789718923382' },
      { timestamp: 1793836800000, name: 'AddUserPhoneAndPendingPasswordChanges1793836800000' },
    ];

    for (const migration of existingMigrations) {
      try {
        // Check if migration already exists before attempting insert
        const exists = await queryRunner.query(
          `SELECT COUNT(*) as count FROM migrations WHERE name = $1`,
          [migration.name],
        );
        if (Number(exists[0]?.count) === 0) {
          await queryRunner.query(
            `INSERT INTO migrations ("timestamp", "name") VALUES ($1, $2)`,
            [migration.timestamp, migration.name],
          );
        }
      } catch {
        // Silently skip if insertion fails (migration already recorded)
      }
    }

    // Now create the new objects we need
    // 1. Create order_number_seq if it doesn't exist
    await queryRunner.query(
      `CREATE SEQUENCE IF NOT EXISTS order_number_seq START WITH 1001 INCREMENT BY 1`,
    );

    // 2. Create idempotency_keys table
    await queryRunner.query(
      `CREATE TABLE IF NOT EXISTS "idempotency_keys" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "key" VARCHAR(255) UNIQUE NOT NULL,
        "order_id" uuid NOT NULL,
        "created_at" TIMESTAMPTZ DEFAULT NOW(),
        CONSTRAINT "PK_idempotency_keys" PRIMARY KEY ("id"),
        CONSTRAINT "FK_idempotency_keys_order" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE NO ACTION
      )`,
    );

    // 3. Create indexes if they don't exist
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "idx_idempotency_keys_key" ON "idempotency_keys"("key")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "idx_idempotency_keys_order_id" ON "idempotency_keys"("order_id")`,
    );
  }

  public async down(_: QueryRunner): Promise<void> {
    // Cannot safely revert this baseline migration
  }
}
