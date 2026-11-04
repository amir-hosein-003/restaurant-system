import { MigrationInterface, QueryRunner } from "typeorm";

export class AddImagePublicIdToMenuItem1789718923382 implements MigrationInterface {
    name = 'AddImagePublicIdToMenuItem1789718923382'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "menu_items" ADD "imagePublicId" character varying`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "menu_items" DROP COLUMN "imagePublicId"`);
    }

}
