import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawn, spawnSync } from 'node:child_process';
import { createInterface } from 'node:readline';
import { parse } from 'smol-toml';

const installDir = path.resolve(process.argv[2]);
const node = path.join(installDir, 'runtime', 'node.exe');
assert.equal(fs.existsSync(path.join(installDir, '.env')), false, 'Fresh install must not ship credentials.');
fs.mkdirSync('.build', { recursive: true });
const sandbox = fs.mkdtempSync(path.resolve('.build', 'installed-smoke-'));
const codexHome = path.join(sandbox, 'codex');
const skillsHome = path.join(sandbox, 'skills');
fs.mkdirSync(codexHome);
const configFile = path.join(codexHome, 'config.toml');
fs.writeFileSync(configFile, '[mcp_servers.other]\ncommand = "keep.exe"\n');
const { registerCodex } = await import(pathToFileURL(path.join(installDir, 'installer', 'register-codex.mjs')));
const registration = registerCodex({ installDir, codexHome, skillsHome });
assert.equal(registration.skills.length, 5);
const registered = parse(fs.readFileSync(configFile, 'utf8'));
assert.equal(registered.mcp_servers.other.command, 'keep.exe');
assert.equal(registered.mcp_servers['sqlserver-dynamic'].command, node);

const child = spawn(node, [path.join(installDir, 'src', 'index.js')], {
    cwd: sandbox,
    env: process.env,
    windowsHide: true,
    stdio: ['pipe', 'pipe', 'pipe']
});
let stderr = '';
child.stderr.on('data', data => { stderr += data; });
const pending = new Map();
let nextId = 1;
const lines = createInterface({ input: child.stdout });
lines.on('line', line => {
    const message = JSON.parse(line);
    const task = pending.get(message.id);
    if (!task) return;
    pending.delete(message.id);
    if (message.error) task.reject(new Error(JSON.stringify(message.error)));
    else task.resolve(message.result);
});
const call = (method, params = {}) => new Promise((resolve, reject) => {
    const id = nextId++;
    pending.set(id, { resolve, reject });
    child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
});
const timer = setTimeout(() => {
    for (const task of pending.values()) task.reject(new Error(`MCP smoke test timed out. ${stderr}`));
    child.kill();
}, 45000);
try {
    await call('initialize', { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'installer-smoke-test', version: '1.0.0' } });
    child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n');
    const { tools } = await call('tools/list');
    assert.equal(tools.length, 3);
    const list = await call('tools/call', { name: 'list_databases', arguments: {} });
    assert.ok(!list.isError, list.content?.[0]?.text);
    const databases = JSON.parse(list.content[0].text);
    assert.ok(databases.length > 0);
    for (const instanceName of new Set(databases.map(row => row.instanceName))) {
        const database = databases.find(row => row.instanceName === instanceName);
        const result = await call('tools/call', {
            name: 'execute_select', arguments: { instanceName, databaseName: database.name, query: 'SELECT DB_NAME() AS databaseName' }
        });
        assert.ok(!result.isError, result.content?.[0]?.text);
        assert.equal(JSON.parse(result.content[0].text)[0].databaseName, database.name);
    }
    console.log(`Installed MCP passed: ${databases.length} databases; query routing across available instances.`);
} finally {
    clearTimeout(timer);
    lines.close();
    child.kill();
}
const unregistered = spawnSync(node, [path.join(installDir, 'installer', 'unregister-codex.mjs')], {
    env: { ...process.env, CODEX_HOME: codexHome }, windowsHide: true, encoding: 'utf8'
});
assert.equal(unregistered.status, 0, unregistered.stderr);
const cleaned = parse(fs.readFileSync(configFile, 'utf8'));
assert.equal(cleaned.mcp_servers['sqlserver-dynamic'], undefined);
assert.equal(cleaned.mcp_servers.other.command, 'keep.exe');
console.log('Installed registration, all five skills, and scoped unregister passed in isolated config.');
