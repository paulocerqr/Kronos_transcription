import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { Video, Audio, Transcricao } from '../models';

export const AppDataSource = new DataSource({
  type: 'postgres',
  host: process.env.POSTGRES_HOST || 'kronos-db',
  port: parseInt(process.env.POSTGRES_PORT || '5432'),
  username: process.env.POSTGRES_USER || 'kronos_user',
  password: process.env.POSTGRES_PASSWORD || 'kronos_password',
  database: process.env.POSTGRES_DB || 'kronos',
  synchronize: process.env.NODE_ENV === 'development', // Cuidado em produção!
  logging: process.env.NODE_ENV === 'development',
  entities: [Video, Audio, Transcricao],
  migrations: ['src/migrations/**/*.ts'],
  subscribers: ['src/subscribers/**/*.ts'],
});

export const initializeDatabase = async (): Promise<void> => {
  try {
    await AppDataSource.initialize();
  } catch (error) {
    console.error('❌ Erro na conexão com PostgreSQL:', error);
    throw error;
  }
};

export default AppDataSource;
