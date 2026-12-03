---
name: usedb
description: Select a validated SQL Server database and instance for subsequent MCP requests. Handles usedb-[DB_NAME], @usedb-[DB_NAME], $usedb-[DB_NAME], or $usedb followed by a database name, with optional -v 2019 or -v 2022.
---

# Select a SQL Server database

Examples: `$usedb Jeonsoft_Masked -v 2022`, `$usedb InventoryDB -v 2019`, or `$usedb [Jeonsoft_Masked]`.

Also accept `usedb-[Jeonsoft_Masked]`, `@usedb-[Jeonsoft_Masked]`, and `$usedb-[Jeonsoft_Masked]`, optionally followed by `-v 2019` or `-v 2022`. Parse the bracket contents as the database name, preserving spaces and hyphens. Reject empty names. The discoverable skill name remains `usedb`; database names are arguments, not separate skills or autocomplete entries.

Use the database-selection workflow in [sqlserver-commands](../sqlserver-commands/SKILL.md). Read it before selecting. Treat the supplied database name as the DB_NAME in @usedb[DB_NAME]; accept bracketed names or a quoted name with spaces. Version 2019 maps to sql2019 and 2022 maps to sql2022. Reject other versions. If no database name is supplied, ask which database to select.

Validate using sqlserver-dynamic MCP's list_databases, filtered by instance when supplied. Without a version, resolve across both instances; if the name exists on both, ask for a version. Confirm the selection only after validation and remember both databaseName and instanceName for this conversation. Do not issue SQL USE or modify configuration. Pass both values explicitly on subsequent list_tables and execute_select calls. Keep the previous selection if validation fails.
