---
name: sqlserver-commands
description: Handle SQL Server chat shortcuts including listalldatabases2019, listalldatabases2022, @listalldatabases, @usedb, and usedb-[DB_NAME] using this project's sqlserver-dynamic MCP.
---

# SQL Server chat commands

Interpret these as user instructions to the AI, not shell commands or SQL statements. Use the sqlserver-dynamic MCP tools. These shortcuts do not add a server-side command parser.

## Commands

| Chat command | MCP action |
| --- | --- |
| `@listalldatabases` | `list_databases({})` to list both instances. |
| `@listalldatabases -v 2019` | `list_databases({instanceName: "sql2019"})` |
| `@listalldatabases -v 2022` | `list_databases({instanceName: "sql2022"})` |
| `listalldatabases2019` | `list_databases({instanceName: "sql2019"})` |
| `listalldatabases2022` | `list_databases({instanceName: "sql2022"})` |
| `usedb-[DB_NAME]` | Validate and select the database across both instances; accepts optional `-v 2019` or `-v 2022`. |
| `@usedb[DB_NAME]` | Resolve the database across both instances, then remember the selected database and instance for this conversation. |
| `@usedb[DB_NAME] -v 2019` | Validate and select the database on sql2019. |
| `@usedb[DB_NAME] -v 2022` | Validate and select the database on sql2022. |

Versions map to instance aliases, not TCP ports: 2019 = sql2019 (SQL authentication); 2022 = sql2022 (Windows authentication as the account running MCP). Reject other version values with a brief usage example; do not silently choose an instance.

The fixed-version listing aliases also accept `@` or `$` prefixes. The `usedb-[DB_NAME]` alias also accepts either prefix; apply the same validation and selection rules as @usedb[DB_NAME]. If a fixed-version listing alias has a conflicting -v argument, ask which instance is intended. Only static skill names are autocomplete entries; DB_NAME is an argument supplied by the user.

Parse text between `@usedb[` and its closing `]` as the database name, preserving spaces and punctuation. Reject an empty name. For a name containing a literal closing bracket, accept the plain-language request instead of guessing the delimiter.

## Listing databases

Call the mapped tool and display database names with their instanceName and status. Listing databases does not change the current selection. Report tool errors accurately. If the connected tool lacks the instanceName parameter or combined results lack instance labels, explain that the MCP connection needs restarting to load the updated project; do not claim the old tool listed both instances or silently replace it with shell execution.

## Selecting a database

Call list_databases with the specified instance filter, or without a filter to search both instances. Prefer an exact database-name match; allow a case-insensitive match only when it identifies one unique result. If the name exists on both instances and no version was supplied, ask the user to choose `-v 2019` or `-v 2022`. Do not use an old selection to resolve that ambiguity.

Only update the selection after successful validation. If the database is missing, inaccessible, ambiguous, or the tool fails, retain the previous selection and report the issue. Confirm the selected database and instance. Do not execute a SQL USE statement: this project has no use_database tool or persistent SQL session.

For later table and SELECT requests, explicitly pass both selected databaseName and instanceName to list_tables or execute_select. An explicit database or instance in a later request overrides the selection for that request; only a selection instruction changes the remembered default. If no database is selected or specified, ask which one to use. Selection lasts within this conversation; do not store it in .env or imply it carries into a new chat.

Example: `@usedb[Jeonsoft_Masked] -v 2022`, followed by “List its tables,” maps to `list_tables({databaseName: "Jeonsoft_Masked", instanceName: "sql2022"})`.

Use SELECT queries within the existing tool restrictions. Never display credentials or modify authentication settings as part of these shortcuts.
