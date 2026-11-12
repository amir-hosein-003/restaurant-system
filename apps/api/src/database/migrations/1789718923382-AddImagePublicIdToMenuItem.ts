import { MigrationInterface, QueryRunner } from "typeorm";

export class AddImagePublicIdToMenuItem1789718923382 implements MigrationInterface {
    name = 'AddImagePublicIdToMenuItem1789718923382'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Add imagePublicId column if it doesn't exist
        const columnExists = await queryRunner.query(
            `SELECT COUNT(*) FROM information_schema.columns
             WHERE table_schema = 'public' AND table_name = 'menu_items' AND column_name = 'imagePublicId'`
        );
        if (Number(columnExists[0]?.count) === 0) {
            await queryRunner.query(`ALTER TABLE "menu_items" ADD "imagePublicId" character varying`);
        }
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "menu_items" DROP COLUMN "imagePublicId"`);
    }

}
