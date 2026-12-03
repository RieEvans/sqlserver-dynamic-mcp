---
name: listalldatabases2022
description: List accessible online databases from SQL Server 2022 only using this project's sqlserver-dynamic MCP.
---

# List SQL Server 2022 databases

When invoked as `$listalldatabases2022`, `@listalldatabases2022`, or `listalldatabases2022`, call sqlserver-dynamic MCP's `list_databases({instanceName: "sql2022"})`.

Display database name, instanceName, and status from the actual response. Do not change the conversation's selected database. Report failures accurately; if the tool lacks instanceName support, explain that the MCP connection needs restarting. Do not silently substitute shell execution or expose credentials. If a conflicting version is supplied, ask which instance the user intends rather than silently changing the fixed 2022 target.
