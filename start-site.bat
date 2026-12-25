@echo off
title Pumpkhaneh - localhost:3000
cd /d "%~dp0"
netstat -ano | findstr /r /c:":3000 .*LISTENING" >nul
if not errorlevel 1 (
  echo Port 3000 is already in use. Opening the site...
  start "" http://localhost:3000
  timeout /t 4 >nul
  exit /b
)
echo Starting the site. Keep this window open.
start "" /min powershell -NoProfile -Command "for($i=0;$i -lt 90;$i++){try{$c=New-Object Net.Sockets.TcpClient('localhost',3000);$c.Close();Start-Process 'http://localhost:3000';break}catch{Start-Sleep 1}}"
call npm run dev
echo.
echo The site stopped. If there is an error above, take a photo of it.
pause
