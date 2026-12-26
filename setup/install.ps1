$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
[Windows.Forms.Application]::EnableVisualStyles()
function Msg($s) { [void][Windows.Forms.MessageBox]::Show($s,'LiquidBrinx') }
function Confirm($s) { return [Windows.Forms.MessageBox]::Show($s,'LiquidBrinx',[Windows.Forms.MessageBoxButtons]::YesNo) -eq 'Yes' }
function NodePath {
 $c = Get-Command node.exe -ErrorAction SilentlyContinue
 $paths = @(); if($c){$paths += $c.Source}; $paths += "$env:ProgramFiles\nodejs\node.exe"; $paths += "$env:LOCALAPPDATA\Programs\nodejs\node.exe"
 foreach($p in $paths){if(Test-Path -LiteralPath $p){$v = & $p --version; if($v -match '^v(\d+)' -and [int]$Matches[1] -ge 22){return $p}}}
 return $null
}
try {
 $f = New-Object Windows.Forms.Form; $f.Text='LiquidBrinx Setup'; $f.Size='800,650'; $f.FormBorderStyle='FixedDialog'; $f.MaximizeBox=$false; $f.StartPosition='CenterScreen'; $f.BackColor=[Drawing.Color]::FromArgb(19,29,43); $f.ForeColor=[Drawing.Color]::FromArgb(232,248,244); $f.Font=New-Object Drawing.Font('Segoe UI',10)
 $t=New-Object Windows.Forms.Label; $t.Text='LIQUIDBRINX  /  SETUP'; $t.ForeColor=[Drawing.Color]::FromArgb(132,244,208); $t.Font=New-Object Drawing.Font('Segoe UI',23,[Drawing.FontStyle]::Bold); $t.SetBounds(28,22,730,50); $f.Controls.Add($t)
 $r=New-Object Windows.Forms.TextBox; $r.Multiline=$true; $r.ReadOnly=$true; $r.ScrollBars='Vertical'; $r.Text=Get-Content -Raw -LiteralPath "$PSScriptRoot\TERMINOS.txt"; $r.BackColor=[Drawing.Color]::FromArgb(32,46,61); $r.ForeColor=[Drawing.Color]::FromArgb(224,239,240); $r.BorderStyle='FixedSingle'; $r.Font=New-Object Drawing.Font('Consolas',9); $r.SetBounds(28,94,724,270); $f.Controls.Add($r)
 $a=New-Object Windows.Forms.CheckBox; $a.Text='Acepto los terminos de uso y la politica de privacidad'; $a.ForeColor=[Drawing.Color]::FromArgb(232,248,244); $a.SetBounds(28,380,724,30); $f.Controls.Add($a)
 $p=New-Object Windows.Forms.TextBox; $p.Text="$env:LOCALAPPDATA\Programs\LiquidBrinx"; $p.BackColor=[Drawing.Color]::FromArgb(43,61,77); $p.ForeColor=[Drawing.Color]::White; $p.BorderStyle='FixedSingle'; $p.SetBounds(28,430,560,34); $f.Controls.Add($p)
 $b=New-Object Windows.Forms.Button; $b.Text='Examinar...'; $b.BackColor=[Drawing.Color]::FromArgb(54,80,93); $b.ForeColor=[Drawing.Color]::White; $b.FlatStyle='Flat'; $b.SetBounds(605,428,145,37); $b.Add_Click({$d=New-Object Windows.Forms.FolderBrowserDialog; if($d.ShowDialog() -eq 'OK'){$p.Text=$d.SelectedPath}}); $f.Controls.Add($b)
 $s=New-Object Windows.Forms.CheckBox; $s.Text='Crear acceso directo en el escritorio'; $s.Checked=$true; $s.ForeColor=[Drawing.Color]::FromArgb(232,248,244); $s.SetBounds(28,487,620,30); $f.Controls.Add($s)
 $ok=New-Object Windows.Forms.Button; $ok.Text='Instalar'; $ok.Enabled=$false; $ok.BackColor=[Drawing.Color]::FromArgb(95,221,179); $ok.ForeColor=[Drawing.Color]::FromArgb(15,34,37); $ok.FlatStyle='Flat'; $ok.Font=New-Object Drawing.Font('Segoe UI',11,[Drawing.FontStyle]::Bold); $ok.SetBounds(575,540,175,44); $ok.DialogResult='OK'; $f.Controls.Add($ok); $a.Add_CheckedChanged({$ok.Enabled=$a.Checked}); $f.AcceptButton=$ok
 if($f.ShowDialog() -ne 'OK'){exit 0}
 $dest=[IO.Path]::GetFullPath($p.Text); if(Test-Path -LiteralPath $dest){if(@(Get-ChildItem -Force -LiteralPath $dest).Count -gt 0){throw 'Seleccione una carpeta vacia para evitar sobrescribir archivos.'}}
 $node=NodePath
 if(!$node){if(!(Confirm 'Se necesita Node.js 22 o superior. Autoriza instalar Node.js LTS mediante winget?')){exit 0}; $w=Get-Command winget.exe -ErrorAction Stop; $proc=Start-Process -FilePath $w.Source -ArgumentList 'install --id OpenJS.NodeJS.LTS --exact --source winget' -Wait -PassThru -WindowStyle Hidden; if($proc.ExitCode -ne 0){throw 'No se pudo instalar Node.js mediante winget.'}; $node=NodePath; if(!$node){throw 'Node.js no detectado. Reinicie el instalador.'}}
 if(!(Confirm 'Autoriza descargar las dependencias del motor desde npm? Se requiere Internet.')){exit 0}
 New-Item -ItemType Directory -Force -Path $dest | Out-Null
 Copy-Item -Path "$PSScriptRoot\payload\*" -Destination $dest -Recurse -Force
 $npm=Join-Path (Split-Path $node) 'node_modules\npm\bin\npm-cli.js'; if(!(Test-Path $npm)){throw 'npm no encontrado junto a Node.js.'}
 $env:Path=(Split-Path $node)+';'+$env:Path
 $log=Join-Path $dest 'instalacion.log'; $err=Join-Path $dest 'instalacion-error.log'
 $proc=Start-Process -FilePath $node -ArgumentList ('"'+$npm+'" install --omit=dev --no-audit --no-fund') -WorkingDirectory $dest -RedirectStandardOutput $log -RedirectStandardError $err -WindowStyle Hidden -Wait -PassThru
 if($proc.ExitCode -ne 0){throw "npm fallo. Consulte $err. Elimine la carpeta parcial antes de reintentar."}
 Copy-Item -LiteralPath $node -Destination (Join-Path $dest 'node.exe')
 if($s.Checked){$shell=New-Object -ComObject WScript.Shell; $link=$shell.CreateShortcut((Join-Path ([Environment]::GetFolderPath('Desktop')) 'LiquidBrinx.lnk')); $link.TargetPath=Join-Path $dest 'LiquidBrinx.exe'; $link.WorkingDirectory=$dest; $link.Save()}
 if(Confirm "Instalacion completada en $dest. Iniciar LiquidBrinx ahora?"){Start-Process -FilePath (Join-Path $dest 'LiquidBrinx.exe') -WorkingDirectory $dest}
} catch {Msg ('Instalacion no completada: '+$_.Exception.Message); exit 1}
