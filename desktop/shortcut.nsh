!macro customInstallMode
 StrCpy $isForceCurrentInstall "1"
!macroend

!macro customFinishPage
 LangString desktopChoice 1045 "Utwórz skrót na pulpicie"
 LangString desktopChoice 1033 "Create a desktop shortcut"
 Function AddShortcut
   ${ifNot} ${FileExists} "$newDesktopLink"
     CreateShortcut "$newDesktopLink" "$appExe" "" "$appExe" 0
     WinShell::SetLnkAUMI "$newDesktopLink" "${APP_ID}"
     WriteRegStr SHELL_CONTEXT "${INSTALL_REGISTRY_KEY}" DesktopLink "$newDesktopLink"
   ${endif}
 FunctionEnd
 Function LaunchGame
   ${StdUtils.ExecShellAsUser} $0 "$launchLink" "open" ""
 FunctionEnd
 !define MUI_FINISHPAGE_RUN
 !define MUI_FINISHPAGE_RUN_FUNCTION LaunchGame
 !define MUI_FINISHPAGE_SHOWREADME
 !define MUI_FINISHPAGE_SHOWREADME_TEXT "$(desktopChoice)"
 !define MUI_FINISHPAGE_SHOWREADME_FUNCTION AddShortcut
 !insertmacro MUI_PAGE_FINISH
!macroend

!macro customUnInstall
 ${ifNot} ${isKeepShortcuts}
   ReadRegStr $0 SHELL_CONTEXT "${INSTALL_REGISTRY_KEY}" DesktopLink
   ${if} $0 == "$oldDesktopLink"
     Delete "$oldDesktopLink"
   ${endif}
 ${endif}
!macroend
