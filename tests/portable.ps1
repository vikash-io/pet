# Run on a Windows desktop without another copy of Mochi already open.
$ErrorActionPreference = 'Stop'
if (Get-Process -Name Mochi -ErrorAction SilentlyContinue) {
  throw 'Quit Mochi before running this test.'
}

$folder = New-Item -ItemType Directory -Path (Join-Path $env:TEMP "Mochi test $([guid]::NewGuid())")
$exe = Join-Path $folder.FullName 'Mochi-Windows-x64.exe'
Copy-Item "$PSScriptRoot\..\dist\Mochi-Windows-x64.exe" $exe
$launcher = Start-Process -FilePath $exe -WorkingDirectory $folder.FullName -PassThru
try {
  $deadline = [DateTime]::UtcNow.AddSeconds(90)
  do {
    if ($launcher.HasExited) { throw "Launcher exited early with code $($launcher.ExitCode)." }
    Start-Sleep -Milliseconds 500
    $cat = Get-Process -Name Mochi -ErrorAction SilentlyContinue |
      Where-Object { $_.MainWindowTitle -like 'Mochi*' } | Select-Object -First 1
  } until ($cat -or [DateTime]::UtcNow -gt $deadline)
  if (!$cat -or !$cat.Responding) { throw 'Mochi did not open a responsive window.' }
  Write-Host "Found $($cat.MainWindowTitle) running from $($cat.Path)"
  if (!$cat.CloseMainWindow() -or !$launcher.WaitForExit(30000) -or $launcher.ExitCode -ne 0) {
    throw 'The portable app did not exit normally.'
  }
  if ((Get-ChildItem $folder.FullName -Force).Count -ne 1) {
    throw 'Mochi left extra files beside the EXE.'
  }
} finally {
  if (!$launcher.HasExited) {
    $launcher.Kill($true)
    $launcher.WaitForExit()
  }
  Remove-Item -LiteralPath $exe
  if (!(Get-ChildItem $folder.FullName -Force)) { Remove-Item -LiteralPath $folder.FullName }
}
