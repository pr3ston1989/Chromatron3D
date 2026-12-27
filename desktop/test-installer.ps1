# Run from a clean per-user Windows session. Never upgrade or remove a player's installation.
$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')
$release = (Resolve-Path -LiteralPath 'release').Path
$installer = Join-Path $release 'Chromatron-Reborn-Setup-x64.exe'
$start = Join-Path ([Environment]::GetFolderPath('Programs')) 'Chromatron Reborn.lnk'
$desktop = Join-Path ([Environment]::GetFolderPath('DesktopDirectory')) 'Chromatron Reborn.lnk'
foreach ($hive in 'HKCU:', 'HKLM:') {
    $known = Get-ItemProperty "$hive\Software\Microsoft\Windows\CurrentVersion\Uninstall\*" -ErrorAction SilentlyContinue |
        Where-Object { $_.DisplayName -like 'Chromatron Reborn*' }
    if ($known) { throw 'Existing installation found' }
}
if ((Test-Path -LiteralPath $start) -or (Test-Path -LiteralPath $desktop) -or
    (Test-Path -LiteralPath "$env:LOCALAPPDATA\Programs\chromatron-reborn") -or
    (Get-Process -Name 'Chromatron Reborn' -ErrorAction SilentlyContinue)) {
    throw 'Existing game or shortcut found'
}
$destination = Join-Path $release ('test-install-' + [guid]::NewGuid().ToString('N'))
if (Test-Path -LiteralPath $destination) { throw 'Expected a new folder' }
$install = Start-Process -FilePath $installer -WindowStyle Hidden -Wait -PassThru -ArgumentList "/S /currentuser /D=$destination"
if ($install.ExitCode) { throw "Setup failed $($install.ExitCode)" }
$exe = Join-Path $destination 'Chromatron Reborn.exe'
$uninstall = Join-Path $destination 'Uninstall Chromatron Reborn.exe'
if (!(Test-Path -LiteralPath $exe) -or !(Test-Path -LiteralPath $uninstall)) { throw "Unexpected setup location $destination" }
try {
    if (!(Test-Path -LiteralPath $start)) { throw 'Start menu shortcut is missing' }
    $link = (New-Object -ComObject WScript.Shell).CreateShortcut($start)
    if ($link.TargetPath -ne $exe) { throw 'Start menu shortcut has the wrong target' }
    node desktop/smoke.mjs $exe
    if ($LASTEXITCODE) { throw 'Installed desktop app failed the smoke test' }
} finally {
    $remove = Start-Process -FilePath $uninstall -WindowStyle Hidden -Wait -PassThru -ArgumentList "/S /currentuser _?=$destination"
    if ($remove.ExitCode -or (Test-Path -LiteralPath $exe) -or (Test-Path -LiteralPath $start)) {
        throw 'Test installation was not fully unregistered'
    }
}
Write-Output 'Setup, Start menu link, game, profile persistence and uninstall passed.'
