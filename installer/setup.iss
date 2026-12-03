#ifndef PayloadDir
  #error PayloadDir must point to the staged application.
#endif
#ifndef OutputDir
  #define OutputDir "..\artifacts"
#endif

[Setup]
AppId={{DD743D84-1597-465D-A0DE-5624F0C7B290}
AppName=SQL Server Dynamic MCP
AppVersion=1.0.0
DefaultDirName={localappdata}\Programs\SQLServerDynamicMCP
DefaultGroupName=SQL Server Dynamic MCP
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
OutputDir={#OutputDir}
OutputBaseFilename=SQLServerDynamicMCP-Setup-1.0.0-x64
Compression=lzma2
SolidCompression=yes
WizardStyle=modern
UninstallDisplayName=SQL Server Dynamic MCP
CloseApplications=no
InfoBeforeFile=INSTALL-NOTES.txt

[Files]
Source: "{#PayloadDir}\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs; Excludes: ".env,*.backup-*,.test-*.env"

[Icons]
Name: "{group}\Configure SQL Connections"; Filename: "{sys}\WindowsPowerShell\v1.0\powershell.exe"; Parameters: "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File ""{app}\installer\configure.ps1"""; WorkingDir: "{app}"
Name: "{group}\Usage and uninstall notes"; Filename: "{app}\installer\INSTALL-NOTES.txt"
Name: "{group}\Uninstall SQL Server Dynamic MCP"; Filename: "{uninstallexe}"

[Run]
Filename: "{sys}\WindowsPowerShell\v1.0\powershell.exe"; Parameters: "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File ""{app}\installer\configure.ps1"""; Description: "Configure SQL connections and register with Codex"; Flags: postinstall nowait skipifsilent

[UninstallRun]
Filename: "{app}\runtime\node.exe"; Parameters: """{app}\installer\unregister-codex.mjs"""; Flags: runhidden waituntilterminated; RunOnceId: "UnregisterCodex"
