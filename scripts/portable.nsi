Unicode true
Name "Mochi"
OutFile "..\dist\Mochi-Windows-x64.exe"
Icon "..\desktop\mochi.ico"
RequestExecutionLevel user
SilentInstall silent
SetCompressor /SOLID lzma

!searchparse /file "..\package.json" '"version": "' VERSION '"'
VIProductVersion "${VERSION}.0"
VIAddVersionKey "ProductName" "Mochi"
VIAddVersionKey "FileDescription" "Mochi desktop cat"
VIAddVersionKey "FileVersion" "${VERSION}"
VIAddVersionKey "LegalCopyright" "Mochi contributors"

Section
  ; NSIS gives each launch its own temporary folder and cleans it up on exit.
  ; Only the runtime goes here. Electron keeps the user's notebook in AppData.
  InitPluginsDir
  SetOutPath "$PLUGINSDIR\Mochi"
  File /r /x "Start here.txt" "..\dist\Mochi-win32-x64\*"
  IfErrors failed
  ExecWait '"$OUTDIR\Mochi.exe"' $0
  IfErrors failed
  SetErrorLevel $0
  Goto done
failed:
  MessageBox MB_OK|MB_ICONSTOP "Mochi couldn't start. Check that there's enough free space and try again."
  SetErrorLevel 1
done:
  SetOutPath "$TEMP"
SectionEnd
