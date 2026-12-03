# Project instructions

## SQL Server chat shortcuts

For `@listalldatabases`, `@usedb[...]`, or an explicit `$sqlserver-commands` invocation, read and follow [.agents/skills/sqlserver-commands/SKILL.md](.agents/skills/sqlserver-commands/SKILL.md).

Also route `listalldatabases2019`, `listalldatabases2022`, and `usedb-[DB_NAME]` (including @ or $ prefixes) through that skill. The version-specific listing commands and `usedb` have their own discoverable skills under `.agents/skills/`.

Treat these as AI chat shortcuts backed by the sqlserver-dynamic MCP tools. They are not executable shell commands. Keep database selections scoped to the conversation.

<!-- codebase-memory-mcp:start -->
# Codebase Knowledge Graph (codebase-memory-mcp)

This project uses codebase-memory-mcp to maintain a knowledge graph of the codebase.
ALWAYS prefer MCP graph tools over grep/glob/file-search for code discovery.

## Priority Order
1. `search_graph` — find functions, classes, routes, variables by pattern
2. `trace_path` — trace who calls a function or what it calls
3. `get_code_snippet` — read specific function/class source code
4. `query_graph` — run Cypher queries for complex patterns
5. `get_architecture` — high-level project summary

## When to fall back to grep/glob
- Searching for string literals, error messages, config values
- Searching non-code files (Dockerfiles, shell scripts, configs)
- When MCP tools return insufficient results

## Examples
- Find a handler: `search_graph(name_pattern=".*OrderHandler.*")`
- Who calls it: `trace_path(function_name="OrderHandler", direction="inbound")`
- Read source: `get_code_snippet(qualified_name="pkg/orders.OrderHandler")`
<!-- codebase-memory-mcp:end -->
