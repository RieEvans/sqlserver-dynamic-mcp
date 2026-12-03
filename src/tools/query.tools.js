
import * as z from 'zod';
import { connectToDatabase }
    from '../services/connection.service.js';

export function registerQueryTools(server) {

    server.registerTool(
        'execute_select',
        {
            description:
                'Execute a read-only SELECT query against an existing SQL Server database. instanceName defaults to sql2019; use sql2022 for the Windows-authenticated instance.',
            inputSchema: {
                databaseName: z.string().min(1),
                instanceName: z.enum(['sql2019', 'sql2022']).optional(),
                query: z.string().min(1)
            }
        },
        async ({ databaseName, query, instanceName }) => {

            const normalized = query.trim();

            // Initial SQL safety restrictions.
            if (!/^SELECT\b/i.test(normalized)) {
                return {
                    isError: true,
                    content: [{
                        type: 'text',
                        text: 'Only SELECT statements are allowed.'
                    }]
                };
            }

            if (
                normalized.includes(';') ||
                normalized.includes('--') ||
                normalized.includes('/*') ||
                normalized.includes('*/')
            ) {
                return {
                    isError: true,
                    content: [{
                        type: 'text',
                        text: 'Multiple statements and SQL comments are not allowed.'
                    }]
                };
            }

            let pool;

            try {
                pool = await connectToDatabase(databaseName, instanceName);

                const result = await pool.request().query(normalized);

                return {
                    content: [{
                        type: 'text',
                        text: JSON.stringify(
                            result.recordset,
                            null,
                            2
                        )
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
            } finally {
                if (pool) {
                    await pool.close();
                }
            }
        }
    );
}
