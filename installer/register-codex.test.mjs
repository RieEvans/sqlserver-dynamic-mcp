import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'smol-toml';
import { registerCodex } from './register-codex.mjs';

fs.mkdirSync('.build', { recursive: true });
function fixture() {
    const root = fs.mkdtempSync(path.resolve('.build', 'registration-test-'));
    const installDir = path.join(root, 'Install Folder');
    const codexHome = path.join(root, 'codex');
    const skillsHome = path.join(root, 'skills');
    fs.mkdirSync(path.join(installDir, '.agents', 'skills', 'usedb'), { recursive: true });
    fs.writeFileSync(path.join(installDir, '.agents', 'skills', 'usedb', 'SKILL.md'), 'new skill');
    fs.mkdirSync(codexHome);
    return { installDir, codexHome, skillsHome, configFile: path.join(codexHome, 'config.toml') };
}

test('registration preserves unrelated settings, quotes Windows paths, and backs up original', () => {
    const f = fixture();
    const original = '# User settings\nmodel = "custom-model"\n[mcp_servers.other]\ncommand = "other.exe"\n[mcp_servers.other.env]\nVALUE = "keep me"\n';
    fs.writeFileSync(f.configFile, original);
    const result = registerCodex(f);
    const config = parse(fs.readFileSync(f.configFile, 'utf8'));
    assert.equal(config.model, 'custom-model');
    assert.deepEqual(config.mcp_servers.other, parse(original).mcp_servers.other);
    assert.equal(config.mcp_servers['sqlserver-dynamic'].command, path.join(f.installDir, 'runtime', 'node.exe'));
    assert.deepEqual(config.mcp_servers['sqlserver-dynamic'].args, [path.join(f.installDir, 'src', 'index.js')]);
    assert.equal(fs.readFileSync(result.backup, 'utf8'), original);
    assert.equal(fs.readFileSync(path.join(f.skillsHome, 'usedb', 'SKILL.md'), 'utf8'), 'new skill');
});

test('existing server requires explicit replacement and preserves prior config in backup', () => {
    const f = fixture();
    const original = '[mcp_servers.sqlserver-dynamic]\ncommand = "old.exe"\n';
    fs.writeFileSync(f.configFile, original);
    assert.throws(() => registerCodex(f), /Confirm replacement/);
    assert.equal(fs.readFileSync(f.configFile, 'utf8'), original);
    const result = registerCodex({ ...f, replace: true });
    assert.equal(fs.readFileSync(result.backup, 'utf8'), original);
});

test('existing skill requires replacement and backups stay outside discovery root', () => {
    const f = fixture();
    fs.mkdirSync(path.join(f.skillsHome, 'usedb'), { recursive: true });
    fs.writeFileSync(path.join(f.skillsHome, 'usedb', 'SKILL.md'), 'old skill');
    assert.throws(() => registerCodex(f), /Skill 'usedb' already exists/);
    assert.equal(fs.existsSync(f.configFile), false);
    registerCodex({ ...f, replace: true });
    assert.deepEqual(fs.readdirSync(f.skillsHome), ['usedb']);
    const backupRoot = path.join(f.codexHome, 'sqlserver-dynamic-backups');
    const backup = fs.readdirSync(backupRoot)[0];
    assert.equal(fs.readFileSync(path.join(backupRoot, backup, 'usedb', 'SKILL.md'), 'utf8'), 'old skill');
});

test('invalid TOML is rejected without changing config or installing skills', () => {
    const f = fixture();
    fs.writeFileSync(f.configFile, '[broken');
    assert.throws(() => registerCodex(f));
    assert.equal(fs.readFileSync(f.configFile, 'utf8'), '[broken');
    assert.equal(fs.existsSync(f.skillsHome), false);
});
