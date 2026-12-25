@echo off
title Pumpkhaneh - hide pumps 3 inch and above
cd /d "%~dp0"
echo.
echo   1 = Hide pumps with 3 inch outlet and above (draft)
echo   2 = Bring them back to the site
echo.
set "c="
set /p c=Type 1 or 2 and press Enter: 
if "%c%"=="1" goto hide
if "%c%"=="2" goto restore
goto end
:hide
node scripts\hide-large-pumps.mjs
if errorlevel 1 goto failed
start "" notepad hidden-large-pumps.txt
echo.
set "ok="
set /p ok=The list is open in Notepad. Hide them all? Type y and press Enter: 
if /i not "%ok%"=="y" goto end
node scripts\hide-large-pumps.mjs --apply
if errorlevel 1 goto failed
goto end
:restore
node scripts\hide-large-pumps.mjs --restore
if errorlevel 1 goto failed
goto end
:failed
echo.
echo Something went wrong. Take a photo of this window.
:end
echo.
pause
