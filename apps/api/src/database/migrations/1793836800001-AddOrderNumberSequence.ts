import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddOrderNumberSequence1793836800001 implements MigrationInterface {
  name = 'AddOrderNumberSequence1793836800001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create sequence if it doesn't exist
    await queryRunner.query(
      `CREATE SEQUENCE IF NOT EXISTS order_number_seq START WITH 1001 INCREMENT BY 1 OWNED BY NONE`
    );

    // Reset sequence to be higher than max existing order number
    // This prevents duplicate key violations when inserting new orders
    await queryRunner.query(
      `SELECT setval(
        'order_number_seq',
        COALESCE((SELECT MAX("orderNumber") FROM "orders"), 1000),
        true
      )`
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP SEQUENCE IF EXISTS order_number_seq`);
  }
}
