import { MigrationInterface, QueryRunner } from "typeorm";

export class InitialSchema1789718923381 implements MigrationInterface {
    name = 'InitialSchema1789718923381'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Create users_role_enum if it doesn't exist
        const usersRoleEnumExists = await queryRunner.query(
            `SELECT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'users_role_enum')`
        );
        if (!usersRoleEnumExists[0]?.exists) {
            await queryRunner.query(`CREATE TYPE "public"."users_role_enum" AS ENUM('ADMIN', 'STAFF')`);
        }

        // Create users table if it doesn't exist
        const usersTableExists = await queryRunner.query(
            `SELECT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'users')`
        );
        if (!usersTableExists[0]?.exists) {
            await queryRunner.query(`CREATE TABLE "users" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "email" character varying NOT NULL, "passwordHash" character varying NOT NULL, "name" character varying NOT NULL, "role" "public"."users_role_enum" NOT NULL DEFAULT 'STAFF', "isActive" boolean NOT NULL DEFAULT true, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_97672ac88f789774dd47f7c8be3" UNIQUE ("email"), CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id"))`);
        }

        // Create menu_items table if it doesn't exist
        const menuItemsTableExists = await queryRunner.query(
            `SELECT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'menu_items')`
        );
        if (!menuItemsTableExists[0]?.exists) {
            await queryRunner.query(`CREATE TABLE "menu_items" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying NOT NULL, "description" text, "ingredients" text, "price" numeric(12,0) NOT NULL, "image" character varying, "categoryId" uuid NOT NULL, "isAvailable" boolean NOT NULL DEFAULT true, "isFeatured" boolean NOT NULL DEFAULT false, "sortOrder" integer NOT NULL DEFAULT '0', "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_57e6188f929e5dc6919168620c8" PRIMARY KEY ("id"))`);
        }

        // Create categories table if it doesn't exist
        const categoriesTableExists = await queryRunner.query(
            `SELECT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'categories')`
        );
        if (!categoriesTableExists[0]?.exists) {
            await queryRunner.query(`CREATE TABLE "categories" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying NOT NULL, "slug" character varying NOT NULL, "description" character varying, "sortOrder" integer NOT NULL DEFAULT '0', "isActive" boolean NOT NULL DEFAULT true, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_420d9f679d41281f282f5bc7d09" UNIQUE ("slug"), CONSTRAINT "PK_24dbc6126a28ff948da33e97d3b" PRIMARY KEY ("id"))`);
        }

        // Create order_items table if it doesn't exist
        const orderItemsTableExists = await queryRunner.query(
            `SELECT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'order_items')`
        );
        if (!orderItemsTableExists[0]?.exists) {
            await queryRunner.query(`CREATE TABLE "order_items" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "orderId" uuid NOT NULL, "menuItemId" character varying NOT NULL, "name" character varying NOT NULL, "quantity" integer NOT NULL, "unitPrice" numeric(12,0) NOT NULL, "totalPrice" numeric(12,0) NOT NULL, CONSTRAINT "PK_005269d8574e6fac0493715c308" PRIMARY KEY ("id"))`);
        }

        // Create payments_method_enum if it doesn't exist
        const paymentsMethodEnumExists = await queryRunner.query(
            `SELECT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'payments_method_enum')`
        );
        if (!paymentsMethodEnumExists[0]?.exists) {
            await queryRunner.query(`CREATE TYPE "public"."payments_method_enum" AS ENUM('ONLINE', 'POS')`);
        }

        // Create payments_status_enum if it doesn't exist
        const paymentsStatusEnumExists = await queryRunner.query(
            `SELECT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'payments_status_enum')`
        );
        if (!paymentsStatusEnumExists[0]?.exists) {
            await queryRunner.query(`CREATE TYPE "public"."payments_status_enum" AS ENUM('PENDING', 'PAID', 'FAILED', 'CANCELLED')`);
        }

        // Create payments table if it doesn't exist
        const paymentsTableExists = await queryRunner.query(
            `SELECT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'payments')`
        );
        if (!paymentsTableExists[0]?.exists) {
            await queryRunner.query(`CREATE TABLE "payments" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "orderId" uuid NOT NULL, "method" "public"."payments_method_enum" NOT NULL, "status" "public"."payments_status_enum" NOT NULL DEFAULT 'PENDING', "amount" numeric(12,0) NOT NULL, "authority" character varying, "refId" character varying, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "REL_af929a5f2a400fdb6913b4967e" UNIQUE ("orderId"), CONSTRAINT "PK_197ab7af18c93fbb0c9b28b4a59" PRIMARY KEY ("id"))`);
        }

        // Create tables table if it doesn't exist
        const tablesTableExists = await queryRunner.query(
            `SELECT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'tables')`
        );
        if (!tablesTableExists[0]?.exists) {
            await queryRunner.query(`CREATE TABLE "tables" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying, "code" character varying(5) NOT NULL, "isActive" boolean NOT NULL DEFAULT true, "allowOrders" boolean NOT NULL DEFAULT true, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_9aaabbcbed3422a25362886e318" UNIQUE ("code"), CONSTRAINT "PK_7cf2aca7af9550742f855d4eb69" PRIMARY KEY ("id"))`);
        }

        // Create orders_status_enum if it doesn't exist
        const ordersStatusEnumExists = await queryRunner.query(
            `SELECT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'orders_status_enum')`
        );
        if (!ordersStatusEnumExists[0]?.exists) {
            await queryRunner.query(`CREATE TYPE "public"."orders_status_enum" AS ENUM('PENDING', 'CONFIRMED', 'PREPARING', 'READY', 'COMPLETED', 'CANCELLED')`);
        }

        // Create orders table if it doesn't exist
        const ordersTableExists = await queryRunner.query(
            `SELECT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'orders')`
        );
        if (!ordersTableExists[0]?.exists) {
            await queryRunner.query(`CREATE TABLE "orders" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "orderNumber" integer NOT NULL, "status" "public"."orders_status_enum" NOT NULL DEFAULT 'PENDING', "totalAmount" numeric(12,0) NOT NULL, "customerName" character varying, "customerPhone" character varying, "customerNote" text, "tableId" uuid, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_59b0c3b34ea0fa5562342f24143" UNIQUE ("orderNumber"), CONSTRAINT "PK_710e2d4957aa5878dfe94e4ac2f" PRIMARY KEY ("id"))`);
        }

        // Create restaurant_settings table if it doesn't exist
        const restaurantSettingsTableExists = await queryRunner.query(
            `SELECT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'restaurant_settings')`
        );
        if (!restaurantSettingsTableExists[0]?.exists) {
            await queryRunner.query(`CREATE TABLE "restaurant_settings" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "restaurantName" character varying NOT NULL DEFAULT 'رستوران من', "logo" character varying, "description" text, "phone" character varying, "address" text, "workingHours" jsonb NOT NULL DEFAULT '[]', "orderingEnabled" boolean NOT NULL DEFAULT true, "onlinePaymentEnabled" boolean NOT NULL DEFAULT true, "posPaymentEnabled" boolean NOT NULL DEFAULT true, "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_21a6a6bcfd4a7c5ba4c80f7080c" PRIMARY KEY ("id"))`);
        }

        // Add foreign key constraints if they don't exist
        const menuCategoryFK = await queryRunner.query(
            `SELECT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_schema = 'public' AND constraint_name = 'FK_d56e5ccc298e8bf721f75a7eb96')`
        );
        if (!menuCategoryFK[0]?.exists) {
            await queryRunner.query(`ALTER TABLE "menu_items" ADD CONSTRAINT "FK_d56e5ccc298e8bf721f75a7eb96" FOREIGN KEY ("categoryId") REFERENCES "categories"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        }

        const orderItemsOrderFK = await queryRunner.query(
            `SELECT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_schema = 'public' AND constraint_name = 'FK_f1d359a55923bb45b057fbdab0d')`
        );
        if (!orderItemsOrderFK[0]?.exists) {
            await queryRunner.query(`ALTER TABLE "order_items" ADD CONSTRAINT "FK_f1d359a55923bb45b057fbdab0d" FOREIGN KEY ("orderId") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        }

        const paymentsOrderFK = await queryRunner.query(
            `SELECT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_schema = 'public' AND constraint_name = 'FK_af929a5f2a400fdb6913b4967e1')`
        );
        if (!paymentsOrderFK[0]?.exists) {
            await queryRunner.query(`ALTER TABLE "payments" ADD CONSTRAINT "FK_af929a5f2a400fdb6913b4967e1" FOREIGN KEY ("orderId") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        }

        const ordersTableFK = await queryRunner.query(
            `SELECT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_schema = 'public' AND constraint_name = 'FK_2a7fdd7af437285a3ef0fc8b64f')`
        );
        if (!ordersTableFK[0]?.exists) {
            await queryRunner.query(`ALTER TABLE "orders" ADD CONSTRAINT "FK_2a7fdd7af437285a3ef0fc8b64f" FOREIGN KEY ("tableId") REFERENCES "tables"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        }
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "orders" DROP CONSTRAINT "FK_2a7fdd7af437285a3ef0fc8b64f"`);
        await queryRunner.query(`ALTER TABLE "payments" DROP CONSTRAINT "FK_af929a5f2a400fdb6913b4967e1"`);
        await queryRunner.query(`ALTER TABLE "order_items" DROP CONSTRAINT "FK_f1d359a55923bb45b057fbdab0d"`);
        await queryRunner.query(`ALTER TABLE "menu_items" DROP CONSTRAINT "FK_d56e5ccc298e8bf721f75a7eb96"`);
        await queryRunner.query(`DROP TABLE "restaurant_settings"`);
        await queryRunner.query(`DROP TABLE "orders"`);
        await queryRunner.query(`DROP TYPE "public"."orders_status_enum"`);
        await queryRunner.query(`DROP TABLE "tables"`);
        await queryRunner.query(`DROP TABLE "payments"`);
        await queryRunner.query(`DROP TYPE "public"."payments_status_enum"`);
        await queryRunner.query(`DROP TYPE "public"."payments_method_enum"`);
        await queryRunner.query(`DROP TABLE "order_items"`);
        await queryRunner.query(`DROP TABLE "categories"`);
        await queryRunner.query(`DROP TABLE "menu_items"`);
        await queryRunner.query(`DROP TABLE "users"`);
        await queryRunner.query(`DROP TYPE "public"."users_role_enum"`);
    }

}
