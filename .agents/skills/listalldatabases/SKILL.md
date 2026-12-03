---
name: listalldatabases
description: List accessible databases on this project's SQL Server 2019 and 2022 instances using sqlserver-dynamic MCP. Accepts an optional -v 2019 or -v 2022 filter.
---

# List SQL Server databases

Invoke with `$listalldatabases`, `$listalldatabases -v 2019`, or `$listalldatabases -v 2022`.

Call sqlserver-dynamic MCP's list_databases tool:
- No version: `{}` to list both instances.
- `-v 2019`: `{instanceName: "sql2019"}`.
- `-v 2022`: `{instanceName: "sql2022"}`.

Reject unsupported versions with a brief usage example. Display database name, instanceName, and status from the actual result. Do not change the conversation's selected database. Report tool failures accurately. If the tool lacks instanceName support or combined results lack instance labels, explain that the MCP connection needs restarting; do not claim both instances were queried or silently substitute shell execution. Never display credentials.
