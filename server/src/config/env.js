import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '../../..');
const SERVER_DIR = path.resolve(__dirname, '../..');

dotenv.config({ path: path.join(ROOT_DIR, '.env') });

export const config = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  jwtSecret: process.env.JWT_SECRET || 'dev-micro-warehouse-secret-change-in-prod',
  dbPath: process.env.DB_PATH
    ? path.resolve(SERVER_DIR, process.env.DB_PATH)
    : path.join(SERVER_DIR, 'data', 'microwarehouse.db'),
  corsOrigin: process.env.CORS_ORIGIN || '*',
  rootDir: ROOT_DIR,
  serverDir: SERVER_DIR,
  uploadsDir: path.join(SERVER_DIR, 'uploads'),
  publicDir: path.join(SERVER_DIR, 'public'),
  clientDistDir: path.join(ROOT_DIR, 'client', 'dist')
};
