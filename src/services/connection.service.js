
import sql from 'mssql';
import { databaseInstances, defaultInstance } from '../config/database.js';

async function connect(database, instanceName) {
    const instance = databaseInstances[instanceName];
    if (!Object.hasOwn(databaseInstances, instanceName)) {
        throw new Error(`Unknown SQL Server instance '${instanceName}'. Use sql2019 or sql2022.`);
    }
    const driver = instance.authentication === 'windows'
        ? (await import('mssql/msnodesqlv8.js')).default
        : sql;
    const pool = new driver.ConnectionPool({ ...instance.config, database });
    if (instance.authentication === 'windows') {
        // node-mssql's ODBC connection string omits this option.
        pool.config.beforeConnect = config => {
            config.conn_str += `;TrustServerCertificate=${instance.config.options.trustServerCertificate ? 'Yes' : 'No'};`;
        };
    }
    // node-mssql shares its default Request constructor across drivers.
    // Bind requests to this pool's driver so both instances can run concurrently.
    pool.request = () => new driver.Request(pool);
    try {
        return await pool.connect();
    } catch (error) {
        await pool.close().catch(() => {});
        throw new Error(`[${instanceName}] ${error.message}`, { cause: error });
    }
}

export async function connectToMaster(instanceName = defaultInstance) {
    return connect('master', instanceName);
}

export async function connectToDatabase(databaseName, instanceName = defaultInstance) {
    const master = await connectToMaster(instanceName);

    try {
        const result = await master.request()
            .input('databaseName', databaseName)
            .query(`
                SELECT name
                FROM sys.databases
                WHERE name = @databaseName
                  AND state_desc = 'ONLINE'
                  AND HAS_DBACCESS(name) = 1
            `);

        if (result.recordset.length === 0) {
            throw new Error(
                `Database '${databaseName}' does not exist, is offline, or is inaccessible.`
            );
        }
    } finally {
        await master.close();
    }

    // Database was validated against SQL Server.
    return connect(databaseName, instanceName);
}
