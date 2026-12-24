@echo off
rem ===================================================================================
rem  Tip-Top-NFC - one click start on any Windows PC (Windows 10 / 11)
rem   1. PHP     : uses XAMPP's PHP, else PHP on this PC, else downloads a portable PHP (once)
rem   2. MySQL   : uses MySQL if it is already running, else starts XAMPP's MySQL,
rem                else downloads a portable MariaDB (once)
rem   3. Database: on a new PC it is created from setup\database.sql (all cards, blog, reviews);
rem                on every start the latest data is saved back to that file
rem   4. Starts the website on a free port and opens it in the browser
rem  Downloads (only when needed) go to the ".runtime" folder next to this file.
rem ===================================================================================
setlocal
title Tip-Top-NFC
cd /d "%~dp0"
set "ROOT=%~dp0"
set "RT=%ROOT%.runtime"
set "PHP_URL=https://downloads.php.net/~windows/releases/archives/php-8.2.12-nts-Win32-vs16-x64.zip"
set "DB_URL=https://archive.mariadb.org/mariadb-10.11.10/winx64-packages/mariadb-10.11.10-winx64.zip"
set "VC_URL=https://aka.ms/vs/17/release/vc_redist.x64.exe"
rem Windows' own download / unzip tools (another "tar" on the PATH, e.g. from Git, cannot read C:\ paths)
set "CURL=%SystemRoot%\System32\curl.exe"
set "TAR=%SystemRoot%\System32\tar.exe"
echo.
echo  ==== Tip-Top-NFC ====
echo.

rem ---------- 1. PHP ----------
echo  [1/4] PHP
set "PHP="
for %%D in (C D E F G) do if not defined PHP if exist "%%D:\xampp\php\php.exe" set "PHP=%%D:\xampp\php\php.exe"
if defined PHP call :php_ok || set "PHP="
if not defined PHP if exist "%RT%\php\php.exe" set "PHP=%RT%\php\php.exe"
if defined PHP call :php_ok || set "PHP="
if not defined PHP for /f "delims=" %%P in ('where php 2^>nul') do if not defined PHP set "PHP=%%P"
if defined PHP call :php_ok || set "PHP="
if not defined PHP call :get_php || goto :fail
echo        using %PHP%

rem ---------- 2. MySQL ----------
echo  [2/4] MySQL
call :port_busy 3306 && (echo        already running& goto :db_ready)
set "MYSQLD="
for %%D in (C D E F G) do if not defined MYSQLD if exist "%%D:\xampp\mysql\bin\mysqld.exe" set "MYSQLD=%%D:\xampp\mysql"
if defined MYSQLD (
  echo        starting XAMPP MySQL
  start "MySQL - keep open" /min "%MYSQLD%\bin\mysqld.exe" --defaults-file="%MYSQLD%\bin\my.ini" --standalone
  goto :db_ready
)
if not exist "%RT%\mariadb\bin\mysqld.exe" call :get_mariadb || goto :fail
if not exist "%RT%\mariadb\data\my.ini" (
  echo        preparing the database folder
  "%RT%\mariadb\bin\mariadb-install-db.exe" --datadir="%RT%\mariadb\data" --port=3306 >nul || goto :fail
)
echo        starting MariaDB
start "MySQL - keep open" /min "%RT%\mariadb\bin\mysqld.exe" --defaults-file="%RT%\mariadb\data\my.ini" --console
:db_ready

rem ---------- 3. database ----------
echo  [3/4] Database
"%PHP%" setup\setup.php start || goto :fail
"%PHP%" setup\setup.php backup

rem ---------- 4. website ----------
echo  [4/4] Website
if not exist "dist\index.html" call :build || goto :fail
set PORT=8000
:find_port
call :port_busy %PORT% && (set /a PORT+=1 & goto :find_port)
set "LAN="
for /f "tokens=2 delims=:" %%A in ('ipconfig ^| findstr /c:"IPv4"') do if not defined LAN set "LAN=%%A"
if defined LAN set "LAN=%LAN: =%"
echo.
echo  ---------------------------------------------------------------
echo   Website     : http://localhost:%PORT%/
echo   Admin panel : http://localhost:%PORT%/admin   (admin@gmail.com / 123)
if defined LAN echo   On a phone  : http://%LAN%:%PORT%/   (same Wi-Fi; allow it if Windows Firewall asks)
echo  ---------------------------------------------------------------
echo   Keep this window open while you use the site. Close it to stop.
echo.
start "" http://localhost:%PORT%/
"%PHP%" -d upload_max_filesize=8M -d post_max_size=20M -d memory_limit=256M -d display_errors=0 -S 0.0.0.0:%PORT% router.php 2>nul
goto :end

rem ===================== helpers =====================

rem PHP 8.1+ with the extensions the site needs?
:php_ok
"%PHP%" -r "exit(PHP_VERSION_ID >= 80100 && extension_loaded('pdo_mysql') && extension_loaded('mbstring') && extension_loaded('fileinfo') && extension_loaded('openssl') ? 0 : 1);" >nul 2>&1
exit /b %errorlevel%

:get_php
echo        downloading portable PHP 8.2 (about 30 MB, only once) ...
if not exist "%RT%" mkdir "%RT%"
"%CURL%" -L --fail --progress-bar -o "%RT%\php.zip" "%PHP_URL%" || (echo        Download failed - check the internet connection.& exit /b 1)
if exist "%RT%\php" rmdir /s /q "%RT%\php"
mkdir "%RT%\php"
"%TAR%" -xf "%RT%\php.zip" -C "%RT%\php" || exit /b 1
del "%RT%\php.zip"
(
  echo extension_dir="%RT%\php\ext"
  echo extension=pdo_mysql
  echo extension=mbstring
  echo extension=fileinfo
  echo extension=openssl
  echo date.timezone=Asia/Kolkata
) > "%RT%\php\php.ini"
set "PHP=%RT%\php\php.exe"
"%PHP%" -v >nul 2>&1 || call :get_vcredist
call :php_ok || (echo        PHP could not start.& exit /b 1)
exit /b 0

rem PHP needs the Microsoft Visual C++ runtime; installs it when missing (Windows asks for permission)
:get_vcredist
echo        installing the Microsoft Visual C++ runtime that PHP needs ...
"%CURL%" -L --fail --progress-bar -o "%RT%\vc_redist.x64.exe" "%VC_URL%" || exit /b 1
"%RT%\vc_redist.x64.exe" /install /passive /norestart
del "%RT%\vc_redist.x64.exe"
exit /b 0

:get_mariadb
echo        no MySQL on this PC - downloading portable MariaDB (about 90 MB, only once) ...
if not exist "%RT%" mkdir "%RT%"
"%CURL%" -L --fail --progress-bar -o "%RT%\mariadb.zip" "%DB_URL%" || (echo        Download failed - check the internet connection.& exit /b 1)
"%TAR%" -xf "%RT%\mariadb.zip" -C "%RT%" || exit /b 1
del "%RT%\mariadb.zip"
for /d %%M in ("%RT%\mariadb-*") do move "%%M" "%RT%\mariadb" >nul
exit /b 0

rem the app is normally already built (dist folder); builds it only if dist is missing
:build
where npm >nul 2>&1 || (echo        The "dist" folder is missing and Node.js is not installed. Copy the full project folder including "dist".& exit /b 1)
echo        building the app (first time only) ...
pushd frontend
call npm install && call npm run build
set "ERR=%errorlevel%"
popd
exit /b %ERR%

rem errorlevel 0 when something already listens on this port
:port_busy
netstat -ano | findstr /r /c:":%1 .*LISTENING" >nul
exit /b %errorlevel%

:fail
echo.
echo  Setup stopped - see the message above.
:end
echo.
pause
endlocal
