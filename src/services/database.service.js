
import { connectToMaster, connectToDatabase }
    from './connection.service.js';
import { databaseInstances } from '../config/database.js';

export async function getDatabases(instanceName) {
    if (instanceName === undefined) {
        const results = await Promise.all(Object.keys(databaseInstances).map(getDatabases));
        return results.flat();
    }
    const pool = await connectToMaster(instanceName);

    try {
        const result = await pool.request().query(`
            SELECT
                name,
                state_desc AS status,
                create_date
            FROM sys.databases
            WHERE database_id > 4
              AND state_desc = 'ONLINE'
              AND HAS_DBACCESS(name) = 1
            ORDER BY name;
        `);

        return result.recordset.map(row => ({ instanceName, ...row }));
    } finally {
        await pool.close();
    }
}

export async function getTables(databaseName, instanceName) {
    const pool = await connectToDatabase(databaseName, instanceName);

    try {
        const result = await pool.request().query(`
            SELECT
                TABLE_SCHEMA,
                TABLE_NAME,
                TABLE_TYPE
            FROM INFORMATION_SCHEMA.TABLES
            ORDER BY TABLE_SCHEMA, TABLE_NAME;
        `);

        return result.recordset;
    } finally {
        await pool.close();
    }
}
