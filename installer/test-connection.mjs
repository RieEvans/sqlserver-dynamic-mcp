import { getDatabases } from '../src/services/database.service.js';
import { databaseInstances } from '../src/config/database.js';

try {
    if (!Object.keys(databaseInstances).length) throw new Error('Enable at least one SQL Server connection.');
    const databases = await getDatabases();
    console.log(JSON.stringify({ ok: true, databaseCount: databases.length }));
} catch (error) {
    console.error(error.message);
    process.exitCode = 1;
}
