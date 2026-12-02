import { config } from './config/env.js';
import { getDb } from './db/database.js';
import { seedDatabase } from './db/seed.js';
import { createApp } from './app.js';

getDb();
const seedResult = seedDatabase();
if (seedResult.seeded) {
  console.log('Initialized database with realistic seed data:', seedResult);
}

const app = createApp();
app.listen(config.port, () => {
  console.log(`Micro-Warehouse Discovery Platform server running on http://localhost:${config.port}`);
});
