param([string]$CompilerPath)
$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path $PSScriptRoot -Parent
$buildRoot = Join-Path $projectRoot '.build'
$payload = Join-Path $buildRoot ('payload-' + [guid]::NewGuid().ToString('N'))
$outputDir = Join-Path $projectRoot 'artifacts'
if (!$CompilerPath) {
    $compiler = Get-Command ISCC.exe -ErrorAction SilentlyContinue
    if ($compiler) { $CompilerPath = $compiler.Source }
}
if (!$CompilerPath -or !(Test-Path -LiteralPath $CompilerPath)) { throw 'Pass -CompilerPath with the path to Inno Setup ISCC.exe.' }
$nodePath = (Get-Command node.exe -ErrorAction Stop).Source
$nodeInfo = (& $nodePath -p 'JSON.stringify({version:process.versions.node,arch:process.arch})') | ConvertFrom-Json
if ($nodeInfo.arch -ne 'x64' -or [int]($nodeInfo.version.Split('.')[0]) -lt 22) { throw 'Build with Windows x64 Node.js 22 or later.' }
New-Item -ItemType Directory -Path $payload, $outputDir -Force | Out-Null
foreach ($name in @('src', '.agents', 'package.json', 'package-lock.json', '.env.example')) {
    Copy-Item -LiteralPath (Join-Path $projectRoot $name) -Destination $payload -Recurse
}
$installerDir = Join-Path $payload 'installer'
$runtimeDir = Join-Path $payload 'runtime'
New-Item -ItemType Directory -Path $installerDir, $runtimeDir -Force | Out-Null
foreach ($name in @('configure.ps1','register-codex.mjs','unregister-codex.mjs','test-connection.mjs','INSTALL-NOTES.txt')) {
    Copy-Item -LiteralPath (Join-Path $PSScriptRoot $name) -Destination $installerDir
}
Copy-Item -LiteralPath $nodePath -Destination (Join-Path $runtimeDir 'node.exe')
$nodeLicense = Join-Path (Split-Path $nodePath -Parent) 'LICENSE'
if (Test-Path -LiteralPath $nodeLicense) { Copy-Item -LiteralPath $nodeLicense -Destination (Join-Path $runtimeDir 'NODE-LICENSE.txt') }
else {
    Invoke-WebRequest -Uri "https://raw.githubusercontent.com/nodejs/node/v$($nodeInfo.version)/LICENSE" -OutFile (Join-Path $runtimeDir 'NODE-LICENSE.txt')
}
Push-Location $payload
try {
    & npm.cmd ci --omit=dev --ignore-scripts --no-audit --no-fund
    if ($LASTEXITCODE -ne 0) { throw 'Production dependency installation failed.' }
    & (Join-Path $runtimeDir 'node.exe') --input-type=module -e "import 'mssql/msnodesqlv8.js'; import 'smol-toml'; import '@modelcontextprotocol/server'; console.log('Bundled runtime and native driver loaded.');"
    if ($LASTEXITCODE -ne 0) { throw 'Bundled native driver or runtime did not load.' }
} finally { Pop-Location }
if (Get-ChildItem -LiteralPath $payload -Recurse -Force -File | Where-Object { $_.Name -eq '.env' -or $_.Name -like '*.backup-*' }) { throw 'Refusing to package credentials or backup files.' }
& $CompilerPath '/Q' "/DPayloadDir=$payload" "/DOutputDir=$outputDir" (Join-Path $PSScriptRoot 'setup.iss')
if ($LASTEXITCODE -ne 0) { throw 'Installer compilation failed.' }
$installer = Join-Path $outputDir 'SQLServerDynamicMCP-Setup-1.0.0-x64.exe'
$hash = (Get-FileHash -LiteralPath $installer -Algorithm SHA256).Hash
[IO.File]::WriteAllText($installer + '.sha256', "$hash  $([IO.Path]::GetFileName($installer))`n")
Write-Output "Installer built: $installer"
