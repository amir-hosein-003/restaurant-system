import { MigrationInterface, QueryRunner } from "typeorm";

export class AddUserPhoneAndPendingPasswordChanges1793836800000 implements MigrationInterface {
    name = 'AddUserPhoneAndPendingPasswordChanges1793836800000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Add phone column if it doesn't exist
        const phoneColumnExists = await queryRunner.query(
            `SELECT COUNT(*) FROM information_schema.columns
             WHERE table_schema = 'public' AND table_name = 'users' AND column_name = 'phone'`
        );
        if (Number(phoneColumnExists[0]?.count) === 0) {
            await queryRunner.query(`ALTER TABLE "users" ADD "phone" character varying`);
        }

        // Create pending_password_changes_purpose_enum if it doesn't exist
        const purposeEnumExists = await queryRunner.query(
            `SELECT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'pending_password_changes_purpose_enum')`
        );
        if (!purposeEnumExists[0]?.exists) {
            await queryRunner.query(`CREATE TYPE "public"."pending_password_changes_purpose_enum" AS ENUM('PASSWORD_CHANGE')`);
        }

        // Create pending_password_changes table if it doesn't exist
        const pendingPasswordChangesTableExists = await queryRunner.query(
            `SELECT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'pending_password_changes')`
        );
        if (!pendingPasswordChangesTableExists[0]?.exists) {
            await queryRunner.query(`CREATE TABLE "pending_password_changes" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "userId" uuid NOT NULL, "purpose" "public"."pending_password_changes_purpose_enum" NOT NULL DEFAULT 'PASSWORD_CHANGE', "otpHash" character varying NOT NULL, "pendingPasswordHash" character varying NOT NULL, "attempts" integer NOT NULL DEFAULT '0', "maxAttempts" integer NOT NULL DEFAULT '5', "expiresAt" TIMESTAMP WITH TIME ZONE NOT NULL, "consumedAt" TIMESTAMP WITH TIME ZONE, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_pending_password_changes" PRIMARY KEY ("id"))`);
            await queryRunner.query(`ALTER TABLE "pending_password_changes" ADD CONSTRAINT "FK_pending_password_changes_user" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
            await queryRunner.query(`CREATE UNIQUE INDEX "IDX_pending_password_changes_active" ON "pending_password_changes" ("userId", "purpose") WHERE "consumedAt" IS NULL`);
        }
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."IDX_pending_password_changes_active"`);
        await queryRunner.query(`ALTER TABLE "pending_password_changes" DROP CONSTRAINT "FK_pending_password_changes_user"`);
        await queryRunner.query(`DROP TABLE "pending_password_changes"`);
        await queryRunner.query(`DROP TYPE "public"."pending_password_changes_purpose_enum"`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "phone"`);
    }

}
