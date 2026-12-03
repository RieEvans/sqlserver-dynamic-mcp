# SQL Server Dynamic MCP

Give AI assistants direct access to SQL Server 2019 and 2022 so they can explore database structures, inspect tables, and query related records. 
This helps the AI trace data relationships and investigate issues using your actual database instead of relying on manually shared SQL snippets.

## Installation
[Download Windows Installer](https://github.com/RieEvans/sqlserver-dynamic-mcp/releases/download/v1.0.0/SQLServerDynamicMCP-Setup-1.0.0-x64.exe)

1. Download SQLServerDynamicMCP-Setup-1.0.0-x64.exe from Releases.
2. Run the installer.
3. Keep “Configure SQL connections and register with Codex” checked.
4. Enable the SQL connections you need:
   - SQL Server 2019: SQL authentication.
   - SQL Server 2022: Windows authentication.
5. Enter your server settings and click Test Connections.
6. Click Save and Finish, then restart Codex.

Setup includes Node.js, registers the MCP connection in your
Codex config.toml, and installs the command skills.

Windows authentication requires a supported 64-bit SQL Server
ODBC driver. SQL Server itself is not included.

## Commands

List databases from both instances:
$listalldatabases

List SQL Server 2019 databases:
$listalldatabases2019

List SQL Server 2022 databases:
$listalldatabases2022

Select a database for this conversation:
$usedb [YourDatabaseName] -v 2022

After selecting a database, ask:
“List all tables in the selected database.”

Use $ in chat to find the skills.

## Reconfigure

Open Start Menu → SQL Server Dynamic MCP → Configure SQL Connections.

Existing configuration is backed up before replacement.
Database selection applies only to the current conversation.

## Credentials

Use your own SQL connection settings.
Never upload .env files, credentials, or configuration backups.
