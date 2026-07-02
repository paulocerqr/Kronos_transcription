import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialMigration1696107600000 implements MigrationInterface {
  name = 'InitialMigration1696107600000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "video" (
        "idVideo" SERIAL NOT NULL,
        "hash" character(64) NOT NULL,
        "dataUpload" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "UQ_video_hash" UNIQUE ("hash"),
        CONSTRAINT "pk_video" PRIMARY KEY ("idVideo")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "audio" (
        "idAudio" SERIAL NOT NULL,
        "idVideo" integer NOT NULL,
        "tempo" interval,
        "formato" character varying(10),
        "hash" character(64) NOT NULL,
        CONSTRAINT "UQ_audio_idVideo" UNIQUE ("idVideo"),
        CONSTRAINT "UQ_audio_hash" UNIQUE ("hash"),
        CONSTRAINT "pk_audio" PRIMARY KEY ("idAudio")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "transcricao" (
        "idTranscricao" SERIAL NOT NULL,
        "idAudio" integer NOT NULL,
        "textoTranscricao" text NOT NULL,
        "dataProcessamento" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "sumario" character varying(255),
        CONSTRAINT "UQ_transcricao_idAudio" UNIQUE ("idAudio"),
        CONSTRAINT "pk_transcricao" PRIMARY KEY ("idTranscricao")
      )
    `);

    await queryRunner.query(`
      ALTER TABLE "audio" 
      ADD CONSTRAINT "fk_audio_video" 
      FOREIGN KEY ("idVideo") REFERENCES "video"("idVideo") 
      ON DELETE CASCADE
    `);

    await queryRunner.query(`
      ALTER TABLE "transcricao" 
      ADD CONSTRAINT "fk_transcricao_audio" 
      FOREIGN KEY ("idAudio") REFERENCES "audio"("idAudio") 
      ON DELETE CASCADE
    `);

    await queryRunner.query(`
      CREATE INDEX "idx_video_hash" ON "video" ("hash")
    `);

    await queryRunner.query(`
      CREATE INDEX "idx_audio_hash" ON "audio" ("hash")
    `);

    
    await queryRunner.query(`
      ALTER TABLE "transcricao" 
      ADD COLUMN "textoComInterlocutores" TEXT NULL
    `);

    await queryRunner.query(`
      ALTER TABLE "transcricao" 
      ADD COLUMN "numeroInterlocutores" INTEGER NULL DEFAULT 1
    `);

    await queryRunner.query(`
      ALTER TABLE "transcricao" 
      ADD COLUMN "temDiarizacao" BOOLEAN NOT NULL DEFAULT FALSE
    `);

  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "transcricao" DROP COLUMN IF EXISTS "temDiarizacao"`);
    await queryRunner.query(`ALTER TABLE "transcricao" DROP COLUMN IF EXISTS "numeroInterlocutores"`);
    await queryRunner.query(`ALTER TABLE "transcricao" DROP COLUMN IF EXISTS "textoComInterlocutores"`);

    await queryRunner.query(`DROP INDEX IF EXISTS "idx_audio_hash"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_video_hash"`);

    await queryRunner.query(`ALTER TABLE "transcricao" DROP CONSTRAINT "fk_transcricao_audio"`);
    await queryRunner.query(`ALTER TABLE "audio" DROP CONSTRAINT "fk_audio_video"`);

    await queryRunner.query(`DROP TABLE "transcricao"`);
    await queryRunner.query(`DROP TABLE "audio"`);
    await queryRunner.query(`DROP TABLE "video"`);

  }
}
