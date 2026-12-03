---
name: listalldatabases2019
description: List accessible online databases from SQL Server 2019 only using this project's sqlserver-dynamic MCP.
---

# List SQL Server 2019 databases

When invoked as `$listalldatabases2019`, `@listalldatabases2019`, or `listalldatabases2019`, call sqlserver-dynamic MCP's `list_databases({instanceName: "sql2019"})`.

Display database name, instanceName, and status from the actual response. Do not change the conversation's selected database. Report failures accurately; if the tool lacks instanceName support, explain that the MCP connection needs restarting. Do not silently substitute shell execution or expose credentials. If a conflicting version is supplied, ask which instance the user intends rather than silently changing the fixed 2019 target.
