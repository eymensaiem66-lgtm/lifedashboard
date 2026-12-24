# Runs on GitHub's Windows machine: install, open the app, take screenshots, uninstall.
$ErrorActionPreference = 'Stop'; $root = Split-Path $PSScriptRoot; $out = "$root\check"; New-Item -ItemType Directory -Force $out | Out-Null
Add-Type -AssemblyName System.Windows.Forms, System.Drawing
function Shot($n) { $b = [Windows.Forms.Screen]::PrimaryScreen.Bounds; $i = New-Object Drawing.Bitmap $b.Width, $b.Height; $g = [Drawing.Graphics]::FromImage($i); $g.CopyFromScreen(0, 0, 0, 0, $i.Size); $i.Save("$out\$n.png"); $g.Dispose(); $i.Dispose() }
function Look($n) { # a rough text picture of a screenshot, so the log shows what was on screen
  $i = [Drawing.Image]::FromFile("$out\$n.png"); $b = New-Object Drawing.Bitmap 150, 46; $g = [Drawing.Graphics]::FromImage($b); $g.InterpolationMode = 'HighQualityBicubic'; $g.DrawImage($i, 0, 0, 150, 46); "LOOK $n $($i.Width)x$($i.Height)"
  for ($y = 0; $y -lt 46; $y++) { $l = ''; for ($x = 0; $x -lt 150; $x++) { $c = $b.GetPixel($x, $y); $v = [Math]::Max($c.R, [Math]::Max($c.G, $c.B)); $l += ' .:-=+*#%@'[[Math]::Min(9, [int][Math]::Floor($v / 18))] }; "|$l|" }; $i.Dispose(); $b.Dispose(); $g.Dispose() }
$setup = (Get-Item "$root\release\ACRION-OS-Setup-*.exe").FullName; $dir = "$env:LOCALAPPDATA\Programs\ACRION OS"
$t = Get-Date; $p = Start-Process $setup "/shots=$out" -PassThru; if (-not $p.WaitForExit(120000)) { Shot 'stuck'; $p.Kill(); throw 'The installer did not finish.' }
"Installer: $(Get-Content "$out\result.txt") in $([int]((Get-Date) - $t).TotalSeconds) s"
if ((Get-Content "$out\result.txt") -ne 'installed') { throw 'Install failed.' }
foreach ($f in "$dir\ACRION OS.exe", "$dir\Uninstall ACRION OS.exe", "$env:APPDATA\Microsoft\Windows\Start Menu\Programs\ACRION OS.lnk", "$([Environment]::GetFolderPath('Desktop'))\ACRION OS.lnk") { if (-not (Test-Path $f)) { throw "Missing: $f" } }
Start-Process "$dir\ACRION OS.exe"; Start-Sleep 12; $n = @(Get-Process 'ACRION OS' -ErrorAction SilentlyContinue).Count; Shot 'app'; "App processes: $n"; if (-not $n) { throw 'The app did not stay open.' }
foreach ($f in 'setup-40', 'setup-104', 'setup-142', 'setup-185', 'app') { Look $f }
# Find our windows by name, because the app has two
Add-Type 'using System;using System.Runtime.InteropServices;public class W{[DllImport("user32.dll",CharSet=CharSet.Unicode)]public static extern IntPtr FindWindow(string c,string t);[DllImport("user32.dll")]public static extern bool IsWindowVisible(IntPtr h);[DllImport("user32.dll")]public static extern bool PostMessage(IntPtr h,uint m,IntPtr w,IntPtr l);[DllImport("user32.dll")]public static extern IntPtr GetForegroundWindow();}'
function Seen($t) { $h = [W]::FindWindow('Chrome_WidgetWin_1', $t); ($h -ne [IntPtr]::Zero) -and [W]::IsWindowVisible($h) }
if (-not (Seen 'ACRION OS')) { throw 'The main window was not found.' }
# The quick-add shortcut, from another window
[Windows.Forms.SendKeys]::SendWait('^+ '); Start-Sleep 4; Shot 'quickadd'; if (-not (Seen 'Quick add')) { throw 'The shortcut did not open quick add.' }
"Quick add has the keyboard: $([W]::GetForegroundWindow() -eq [W]::FindWindow('Chrome_WidgetWin_1', 'Quick add'))"
[Windows.Forms.SendKeys]::SendWait('gym tomorrow 6pm'); Start-Sleep 1; Shot 'typed'; Look 'typed'; [Windows.Forms.SendKeys]::SendWait('{ENTER}'); Start-Sleep 2; if (Seen 'Quick add') { throw 'Typing a line and pressing Enter did not work.' }
[Windows.Forms.SendKeys]::SendWait('^+ '); Start-Sleep 2; if (-not (Seen 'Quick add')) { throw 'Quick add did not open a second time.' }; [Windows.Forms.SendKeys]::SendWait('{ESC}'); Start-Sleep 1; if (Seen 'Quick add') { throw 'Escape did not close quick add.' }
"Quick add: opens, takes typing, saves on Enter, closes on Escape"
# Closing the window should leave it running by the clock
[void][W]::PostMessage([W]::FindWindow('Chrome_WidgetWin_1', 'ACRION OS'), 0x10, [IntPtr]::Zero, [IntPtr]::Zero); Start-Sleep 3
if (-not @(Get-Process 'ACRION OS' -ErrorAction SilentlyContinue).Count) { throw 'It quit instead of moving to the tray.' }; if (Seen 'ACRION OS') { throw 'The window did not close.' }
if (-not (Test-Path "$env:APPDATA\ACRION OS\settings.json")) { throw 'The tray notice was not recorded.' }
Start-Process "$dir\ACRION OS.exe"; Start-Sleep 3; if (-not (Seen 'ACRION OS')) { throw 'Opening it again did not bring the window back.' }
"Tray: still running after the window closed"
# Update over the top while it's running, then remove it
$t = Get-Date; $p = Start-Process $setup '/S' -PassThru; if (-not $p.WaitForExit(120000) -or $p.ExitCode) { throw "Silent update failed: $($p.ExitCode)" }; if (@(Get-Process 'ACRION OS' -ErrorAction SilentlyContinue).Count) { throw 'The old copy was still running after the update.' }
Start-Process "$dir\Uninstall ACRION OS.exe" '/S' -Wait; Start-Sleep 8
if (Test-Path $dir) { throw 'Uninstall left the app behind.' }; if (Test-Path 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\ACRION OS') { throw 'Uninstall left its registry entry.' }
if (-not (Test-Path "$env:APPDATA\ACRION OS\Local Storage")) { throw 'Saved data should survive an uninstall.' }
'Install, launch, update and uninstall all worked.'
