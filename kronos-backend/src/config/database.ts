import { Pool } from 'pg';

const pool = new Pool({
  host: process.env.POSTGRES_HOST || 'kronos-db',
  port: parseInt(process.env.POSTGRES_PORT || '5432'),
  database: process.env.POSTGRES_DB || 'kronos',
  user: process.env.POSTGRES_USER || 'kronos_user',
  password: process.env.POSTGRES_PASSWORD || 'kronos_password',
});

pool.on('connect', () => {
});

pool.on('error', (err) => {
  console.error('❌ Erro na conexão com PostgreSQL:', err);
});

export default pool;
