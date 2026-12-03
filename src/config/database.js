
import dotenv from 'dotenv';

dotenv.config({
    path: process.env.SQLSERVER_MCP_ENV_FILE || new URL('../../.env', import.meta.url),
    quiet: true
});

export const databaseConfig = {
    server: process.env.DB_SERVER,
    port: Number(process.env.DB_PORT || 1433),

    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,

    options: {
        encrypt: process.env.DB_ENCRYPT === 'true',
        trustServerCertificate:
            process.env.DB_TRUST_CERT === 'true'
    },

    pool: {
        max: 5,
        min: 0,
        idleTimeoutMillis: 30000
    },

    connectionTimeout: 15000,
    requestTimeout: 30000
};

export const defaultInstance = process.env.DB_2019_ENABLED === 'false' ? 'sql2022' : 'sql2019';

export const databaseInstances = {
    sql2019: { authentication: 'sql', config: databaseConfig },
    sql2022: {
        authentication: 'windows',
        config: {
            server: process.env.DB_2022_SERVER || 'localhost',
            ...(process.env.DB_2022_PORT ? { port: Number(process.env.DB_2022_PORT) } : {}),
            driver: process.env.DB_2022_DRIVER || 'ODBC Driver 17 for SQL Server',
            options: {
                instanceName: process.env.DB_2022_PORT ? undefined : (process.env.DB_2022_INSTANCE || 'SQL2022'),
                trustedConnection: true,
                encrypt: process.env.DB_2022_ENCRYPT === 'true',
                trustServerCertificate: process.env.DB_2022_TRUST_CERT !== 'false'
            },
            pool: { ...databaseConfig.pool },
            connectionTimeout: 15000,
            requestTimeout: 30000
        }
    }
};

// Existing installations keep both connections unless explicitly disabled.
if (process.env.DB_2019_ENABLED === 'false') delete databaseInstances.sql2019;
if (process.env.DB_2022_ENABLED === 'false') delete databaseInstances.sql2022;
