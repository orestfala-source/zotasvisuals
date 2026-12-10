; Дозволяє процесам Chromium (GPU / renderer у пісочниці) читати файли програми.
; Без цього на деяких ПК лаунчер падає одразу після запуску (0xC0000022).
!macro customInstall
  nsExec::ExecToLog 'icacls "$INSTDIR" /grant *S-1-5-32-545:(OI)(CI)RX *S-1-15-2-1:(OI)(CI)RX /T /C /Q'
!macroend
