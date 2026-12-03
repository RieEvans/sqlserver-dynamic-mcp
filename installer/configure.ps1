param([string]$InstallDir = (Split-Path $PSScriptRoot -Parent))
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
[System.Windows.Forms.Application]::EnableVisualStyles()
$node = Join-Path $InstallDir 'runtime/node.exe'
$envFile = Join-Path $InstallDir '.env'
$form = New-Object System.Windows.Forms.Form
$form.Text = 'SQL Server Dynamic MCP - Connection Setup'
$form.ClientSize = New-Object System.Drawing.Size(660, 650)
$form.StartPosition = 'CenterScreen'
$form.FormBorderStyle = 'FixedDialog'
$form.MaximizeBox = $false

function Add-Label($text, $x, $y, $width = 200) {
    $control = New-Object System.Windows.Forms.Label
    $control.Text = $text
    $control.SetBounds($x, $y, $width, 22)
    $form.Controls.Add($control)
}
function Add-Input($value, $x, $y, $width = 390) {
    $control = New-Object System.Windows.Forms.TextBox
    $control.Text = $value
    $control.SetBounds($x, $y, $width, 24)
    $form.Controls.Add($control)
    return $control
}
function Add-Check($text, $checked, $x, $y, $width = 600) {
    $control = New-Object System.Windows.Forms.CheckBox
    $control.Text = $text
    $control.Checked = $checked
    $control.SetBounds($x, $y, $width, 25)
    $form.Controls.Add($control)
    return $control
}
function Show-Error($message) {
    [System.Windows.Forms.MessageBox]::Show($message, 'SQL Server Dynamic MCP', 'OK', 'Error') | Out-Null
}
function Run-Node($script, [string[]]$extraArgs = @()) {
    $info = New-Object System.Diagnostics.ProcessStartInfo
    $info.FileName = $node
    $info.Arguments = '"' + (Join-Path $PSScriptRoot $script) + '" ' + ($extraArgs -join ' ')
    $info.WorkingDirectory = $InstallDir
    $info.UseShellExecute = $false
    $info.CreateNoWindow = $true
    $info.RedirectStandardOutput = $true
    $info.RedirectStandardError = $true
    $process = New-Object System.Diagnostics.Process
    $process.StartInfo = $info
    try {
        $null = $process.Start()
        $stdoutTask = $process.StandardOutput.ReadToEndAsync()
        $stderrTask = $process.StandardError.ReadToEndAsync()
        $process.WaitForExit()
        $stdout = $stdoutTask.Result
        $stderr = $stderrTask.Result
        if ($process.ExitCode -ne 0) { throw $stderr.Trim() }
        return $stdout
    } finally { $process.Dispose() }
}
function Protect-Settings($file) {
    $sid = [System.Security.Principal.WindowsIdentity]::GetCurrent().User.Value
    & icacls.exe $file /inheritance:r /grant:r "*$($sid):(F)" '*S-1-5-18:(F)' | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'Could not restrict access to the settings file.' }
}
function Get-SettingsText {
    if (!$enabled2019.Checked -and !$enabled2022.Checked) { throw 'Enable at least one connection.' }
    if ($enabled2019.Checked) {
        if (!$server2019.Text.Trim() -or !$username.Text.Trim() -or !$password.Text) { throw 'Enter the 2019 server, username, and password.' }
        $portNumber = 0
        if (![int]::TryParse($port2019.Text, [ref]$portNumber) -or $portNumber -lt 1 -or $portNumber -gt 65535) { throw 'The 2019 port must be between 1 and 65535.' }
    }
    if ($enabled2022.Checked) {
        if (!$server2022.Text.Trim()) { throw 'Enter the 2022 server.' }
        if (!$instance2022.Text.Trim() -and !$port2022.Text.Trim()) { throw 'Enter the 2022 instance name or TCP port.' }
        if ($port2022.Text.Trim()) {
            $portNumber = 0
            if (![int]::TryParse($port2022.Text, [ref]$portNumber) -or $portNumber -lt 1 -or $portNumber -gt 65535) { throw 'The 2022 port must be between 1 and 65535.' }
        }
        if (!$driver.Text.Trim()) { throw 'Select an installed SQL Server ODBC driver.' }
    }
    $values = [ordered]@{
        DB_2019_ENABLED = $enabled2019.Checked.ToString().ToLowerInvariant()
        DB_SERVER = $server2019.Text.Trim()
        DB_PORT = $port2019.Text.Trim()
        DB_USER = $username.Text.Trim()
        DB_PASSWORD = $password.Text
        DB_ENCRYPT = $encrypt2019.Checked.ToString().ToLowerInvariant()
        DB_TRUST_CERT = $trust2019.Checked.ToString().ToLowerInvariant()
        DB_2022_ENABLED = $enabled2022.Checked.ToString().ToLowerInvariant()
        DB_2022_SERVER = $server2022.Text.Trim()
        DB_2022_INSTANCE = $instance2022.Text.Trim()
        DB_2022_PORT = $port2022.Text.Trim()
        DB_2022_DRIVER = $driver.Text
        DB_2022_ENCRYPT = $encrypt2022.Checked.ToString().ToLowerInvariant()
        DB_2022_TRUST_CERT = $trust2022.Checked.ToString().ToLowerInvariant()
    }
    $lines = foreach ($entry in $values.GetEnumerator()) {
        $value = [string]$entry.Value
        if ($value.Contains("`r") -or $value.Contains("`n")) { throw 'Settings cannot contain line breaks.' }
        # dotenv accepts single, double, or backtick quoted values without stripping #.
        $quote = @("'", '"', '`') | Where-Object { !$value.Contains($_) } | Select-Object -First 1
        if (!$quote) { throw 'A setting contains all three quote types. Use a value without at least one quote type.' }
        "$($entry.Key)=$quote$value$quote"
    }
    return ($lines -join "`r`n") + "`r`n"
}

Add-Label 'Configure your SQL connections, then register this installation with Codex.' 20 15 620
$enabled2019 = Add-Check 'Enable SQL Server 2019 - SQL authentication' $true 20 48
Add-Label 'Server / hostname' 25 82
$server2019 = Add-Input 'localhost' 220 80
Add-Label 'TCP port' 25 114
$port2019 = Add-Input '1433' 220 112
Add-Label 'SQL username' 25 146
$username = Add-Input '' 220 144
Add-Label 'SQL password' 25 178
$password = Add-Input '' 220 176
$password.UseSystemPasswordChar = $true
$encrypt2019 = Add-Check 'Encrypt connection' $true 25 209 260
$trust2019 = Add-Check 'Trust server certificate' $false 320 209 300

$enabled2022 = Add-Check 'Enable SQL Server 2022 - Windows authentication' $true 20 254
Add-Label 'Server / hostname' 25 288
$server2022 = Add-Input 'localhost' 220 286
Add-Label 'Instance name' 25 320
$instance2022 = Add-Input 'SQL2022' 220 318
Add-Label 'TCP port (optional)' 25 352
$port2022 = Add-Input '' 220 350
Add-Label 'Port overrides instance name. Windows authentication uses your current Windows account.' 25 382 610
Add-Label 'ODBC driver (64-bit)' 25 414
$driver = New-Object System.Windows.Forms.ComboBox
$driver.DropDownStyle = 'DropDownList'
$driver.SetBounds(220, 412, 390, 25)
$form.Controls.Add($driver)
try {
    $drivers = @(Get-OdbcDriver -Platform '64-bit' | Where-Object { $_.Name -match '^(ODBC Driver (17|18) for SQL Server|SQL Server Native Client 11.0)$' } | Sort-Object Name -Descending)
    foreach ($item in $drivers) { $null = $driver.Items.Add($item.Name) }
    if ($driver.Items.Count) { $driver.SelectedIndex = 0 }
} catch {}
$encrypt2022 = Add-Check 'Encrypt connection' $true 25 447 260
$trust2022 = Add-Check 'Trust server certificate' $false 320 447 300
$register = Add-Check 'Register MCP and install skills for my Windows user' $true 20 492
$replace = Add-Check 'Replace existing sqlserver-dynamic registration / matching skills (with backups)' $false 20 522
Add-Label 'Existing config values are preserved; TOML formatting/comments may change. Restart Codex after setup.' 20 553 620

$test = New-Object System.Windows.Forms.Button
$test.Text = 'Test Connections'
$test.SetBounds(20, 594, 160, 32)
$form.Controls.Add($test)
$save = New-Object System.Windows.Forms.Button
$save.Text = 'Save and Finish'
$save.SetBounds(440, 594, 180, 32)
$form.Controls.Add($save)
$script:lastTestText = $null
$test.Add_Click({
    $temporaryEnv = Join-Path $InstallDir ('.test-' + [guid]::NewGuid().ToString('N') + '.env')
    $previousEnv = $env:SQLSERVER_MCP_ENV_FILE
    try {
        $text = Get-SettingsText
        [IO.File]::WriteAllText($temporaryEnv, $text, (New-Object Text.UTF8Encoding($false)))
        Protect-Settings $temporaryEnv
        $env:SQLSERVER_MCP_ENV_FILE = $temporaryEnv
        $form.UseWaitCursor = $true
        $result = (Run-Node 'test-connection.mjs') | ConvertFrom-Json
        $script:lastTestText = $text
        [System.Windows.Forms.MessageBox]::Show("Connection successful. Accessible databases: $($result.databaseCount)", 'Test Connection') | Out-Null
    } catch { Show-Error $_.Exception.Message } finally {
        $form.UseWaitCursor = $false
        $env:SQLSERVER_MCP_ENV_FILE = $previousEnv
        if (Test-Path -LiteralPath $temporaryEnv) { Remove-Item -LiteralPath $temporaryEnv -Force }
    }
})
$save.Add_Click({
    try {
        $text = Get-SettingsText
        if ($text -ne $script:lastTestText) {
            $answer = [System.Windows.Forms.MessageBox]::Show('These settings have not passed a connection test. Save anyway?', 'Connection Setup', 'YesNo', 'Question')
            if ($answer -ne 'Yes') { return }
        }
        if (Test-Path -LiteralPath $envFile) {
            $answer = [System.Windows.Forms.MessageBox]::Show('Replace existing connection settings? A backup will be kept.', 'Connection Setup', 'YesNo', 'Question')
            if ($answer -ne 'Yes') { return }
            $backup = $envFile + '.backup-' + [DateTime]::UtcNow.Ticks
            Copy-Item -LiteralPath $envFile -Destination $backup
            Protect-Settings $backup
        }
        [IO.File]::WriteAllText($envFile, $text, (New-Object Text.UTF8Encoding($false)))
        Protect-Settings $envFile
        if ($register.Checked) {
            $extraArgs = @()
            if ($replace.Checked) { $extraArgs = @('--replace') }
            $null = Run-Node 'register-codex.mjs' $extraArgs
        }
        [System.Windows.Forms.MessageBox]::Show('Settings saved. Restart Codex to load the MCP connection and skills.', 'Setup Complete') | Out-Null
        $form.Close()
    } catch { Show-Error $_.Exception.Message }
})
$null = $form.ShowDialog()
$form.Dispose()
