; LiquidBrinx Windows installer - self contained build
#define MyAppName "LiquidBrinx"
#define MyAppVersion "0.4.0"
#define MyAppExeName "LiquidBrinx.exe"

[Setup]
AppId={{ED4B0B97-67DC-4A9B-A8B4-591642A06D37}
AppName={#MyAppName}
AppVersion={#MyAppVersion}
AppPublisher=LiquidBrinx
DefaultDirName={userdocs}\App\LiquidBrinx
UsePreviousAppDir=no
DefaultGroupName=LiquidBrinx
DisableProgramGroupPage=yes
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
OutputDir=..\dist
OutputBaseFilename=LiquidBrinxSetup
Compression=lzma2
SolidCompression=yes
WizardStyle=modern
WizardSizePercent=110
SetupLogging=yes
LicenseFile=TERMINOS.txt
UninstallDisplayIcon={app}\{#MyAppExeName}
CloseApplications=yes
RestartApplications=no

[Languages]
Name: "spanish"; MessagesFile: "compiler:Languages\Spanish.isl"

[Tasks]
Name: "desktopicon"; Description: "Crear acceso directo en el escritorio"; GroupDescription: "Accesos directos:"; Flags: checkedonce

[Files]
Source: "..\payload\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{autoprograms}\LiquidBrinx"; Filename: "{app}\{#MyAppExeName}"; WorkingDir: "{app}"
Name: "{autodesktop}\LiquidBrinx"; Filename: "{app}\{#MyAppExeName}"; WorkingDir: "{app}"; Tasks: desktopicon

[Run]
Filename: "{app}\{#MyAppExeName}"; Description: "Iniciar LiquidBrinx ahora"; Flags: nowait postinstall skipifsilent
