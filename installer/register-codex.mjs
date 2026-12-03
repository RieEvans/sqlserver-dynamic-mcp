import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { parse, stringify } from 'smol-toml';

export function registerCodex({ installDir, codexHome, skillsHome, replace = false }) {
    const configFile = path.join(codexHome, 'config.toml');
    const previous = fs.existsSync(configFile) ? fs.readFileSync(configFile, 'utf8') : '';
    const config = parse(previous);
    const current = config.mcp_servers?.['sqlserver-dynamic'];
    if (current && !replace) {
        throw new Error('An sqlserver-dynamic connection already exists. Confirm replacement in setup.');
    }
    const skillsSource = path.join(installDir, '.agents', 'skills');
    const names = fs.readdirSync(skillsSource).filter(name =>
        fs.existsSync(path.join(skillsSource, name, 'SKILL.md')));
    for (const name of names) {
        if (fs.existsSync(path.join(skillsHome, name)) && !replace) {
            throw new Error(`Skill '${name}' already exists. Confirm replacement in setup.`);
        }
    }
    config.mcp_servers ??= {};
    config.mcp_servers['sqlserver-dynamic'] = {
        command: path.join(installDir, 'runtime', 'node.exe'),
        args: [path.join(installDir, 'src', 'index.js')],
        cwd: installDir
    };
    const updated = stringify(config);
    parse(updated);
    fs.mkdirSync(codexHome, { recursive: true });
    const backupSuffix = `.backup-${Date.now()}-${process.pid}`;
    if (previous) fs.copyFileSync(configFile, configFile + backupSuffix, fs.constants.COPYFILE_EXCL);
    fs.mkdirSync(skillsHome, { recursive: true });
    for (const name of names) {
        const target = path.join(skillsHome, name);
        if (fs.existsSync(target)) {
            const skillBackup = path.join(codexHome, 'sqlserver-dynamic-backups', backupSuffix, name);
            fs.cpSync(target, skillBackup, { recursive: true, errorOnExist: true, force: false });
        }
        fs.cpSync(path.join(skillsSource, name), target, { recursive: true });
    }
    // Recheck before writing so a concurrent config edit is never overwritten.
    const latest = fs.existsSync(configFile) ? fs.readFileSync(configFile, 'utf8') : '';
    if (latest !== previous) throw new Error('Codex config changed during setup. Please retry registration.');
    const temporaryFile = configFile + `.tmp-${process.pid}`;
    fs.writeFileSync(temporaryFile, updated, { flag: 'wx' });
    fs.renameSync(temporaryFile, configFile);
    return { configFile, skillsHome, skills: names, backup: previous ? configFile + backupSuffix : null };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    try {
        const installDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
        const codexHome = process.env.CODEX_HOME || path.join(os.homedir(), '.codex');
        const result = registerCodex({
            installDir, codexHome,
            skillsHome: path.join(os.homedir(), '.agents', 'skills'),
            replace: process.argv.includes('--replace')
        });
        console.log(JSON.stringify(result));
    } catch (error) {
        console.error(error.message);
        process.exitCode = 1;
    }
}
