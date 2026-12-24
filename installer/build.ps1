# Builds ACRION-OS-Setup-x.x.x.exe from release\win-unpacked. Run on Windows after: npx electron-builder --win dir
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot; $v = (Get-Content "$root\package.json" -Raw | ConvertFrom-Json).version
$work = "$root\release\setup"; New-Item -ItemType Directory -Force $work | Out-Null
Set-Content "$work\Info.cs" "static class Info { public const string Version = `"$v`"; }"
$csc = "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
& $csc /nologo /optimize+ /platform:anycpu /target:winexe "/win32icon:$root\build\icon.ico" "/resource:$PSScriptRoot\hands.bin,hands.bin" "/resource:$PSScriptRoot\glyphs.bin,glyphs.bin" /r:System.dll /r:System.Core.dll /r:System.Drawing.dll /r:System.Windows.Forms.dll /r:System.IO.Compression.dll "/out:$work\stub.exe" "$PSScriptRoot\Installer.cs" "$work\Info.cs"
if ($LASTEXITCODE) { throw 'The installer did not compile.' }
$zip = "$work\app.zip"; if (Test-Path $zip) { Remove-Item $zip }
$seven = Get-Command 7z -ErrorAction SilentlyContinue
if ($seven) { Push-Location "$root\release\win-unpacked"; & $seven.Source a -tzip -mx=7 -bso0 -bsp0 $zip *; $bad = $LASTEXITCODE; Pop-Location; if ($bad) { throw 'Packing failed.' } }
else { Add-Type -AssemblyName System.IO.Compression.FileSystem; [IO.Compression.ZipFile]::CreateFromDirectory("$root\release\win-unpacked", $zip) }
$out = "$root\release\ACRION-OS-Setup-$v.exe"; $o = [IO.File]::Create($out)
foreach ($f in "$work\stub.exe", $zip) { $i = [IO.File]::OpenRead($f); $i.CopyTo($o); $i.Close() }
$len = [BitConverter]::GetBytes([long](Get-Item $zip).Length); $o.Write($len, 0, 8); $m = [Text.Encoding]::ASCII.GetBytes('ACRIONZ1'); $o.Write($m, 0, 8); $o.Close()
Write-Host "Built $out ($([math]::Round((Get-Item $out).Length / 1MB)) MB)"
