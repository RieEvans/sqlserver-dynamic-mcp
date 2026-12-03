
import * as z from 'zod';
import {
    getDatabases,
    getTables
} from '../services/database.service.js';

export function registerDatabaseTools(server) {

    server.registerTool(
        'list_databases',
        {
            description:
                'List accessible online user databases from both SQL Server instances, or filter by instanceName. Each database includes its instanceName.',
            inputSchema: {
                instanceName: z.enum(['sql2019', 'sql2022']).optional()
            }
        },
        async ({ instanceName }) => {
            try {
                const databases = await getDatabases(instanceName);

                return {
                    content: [{
                        type: 'text',
                        text: JSON.stringify(databases, null, 2)
                    }]
                };
            } catch (error) {
                return {
                    isError: true,
                    content: [{
                        type: 'text',
                        text: error.message
                    }]
                };
            }
        }
    );

    server.registerTool(
        'list_tables',
        {
            description:
                'List tables in a SQL Server database. instanceName defaults to sql2019; use sql2022 for the Windows-authenticated instance.',
            inputSchema: {
                databaseName: z.string().min(1),
                instanceName: z.enum(['sql2019', 'sql2022']).optional()
            }
        },
        async ({ databaseName, instanceName }) => {
            try {
                const tables = await getTables(databaseName, instanceName);

                return {
                    content: [{
                        type: 'text',
                        text: JSON.stringify(tables, null, 2)
                    }]
                };
            } catch (error) {
                return {
                    isError: true,
                    content: [{
                        type: 'text',
                        text: error.message
                    }]
                };
            }
        }
    );
}
