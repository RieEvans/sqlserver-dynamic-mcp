import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { parse, stringify } from 'smol-toml';

// Remove only a registration that still points at this installation.
const installDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const configFile = path.join(process.env.CODEX_HOME || path.join(os.homedir(), '.codex'), 'config.toml');
try {
    if (fs.existsSync(configFile)) {
        const original = fs.readFileSync(configFile, 'utf8');
        const config = parse(original);
        const entry = config.mcp_servers?.['sqlserver-dynamic'];
        if (entry?.command === path.join(installDir, 'runtime', 'node.exe') && entry.cwd === installDir) {
            delete config.mcp_servers['sqlserver-dynamic'];
            fs.copyFileSync(configFile, configFile + `.backup-uninstall-${Date.now()}`, fs.constants.COPYFILE_EXCL);
            const updated = stringify(config);
            if (fs.readFileSync(configFile, 'utf8') !== original) throw new Error('Config changed during uninstall. Registration left unchanged.');
            const temporary = configFile + `.tmp-${process.pid}`;
            fs.writeFileSync(temporary, updated, { flag: 'wx' });
            fs.renameSync(temporary, configFile);
        }
    }
} catch (error) {
    console.error(`Please remove the sqlserver-dynamic Codex registration manually: ${error.message}`);
    process.exitCode = 1;
}
