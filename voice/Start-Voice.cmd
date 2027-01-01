@echo off
setlocal EnableExtensions DisableDelayedExpansion
chcp 65001 >nul
pushd "%~dp0" || exit /b 1
set "HM=%~dp0HachiMic"
if defined HACHIMIC_ROOT set "HM=%HACHIMIC_ROOT%"
if not "%~1"=="" set "HM=%~f1"
if exist "%HM%\studio\torch_engine.py" goto found
if not "%~1"=="" goto missing
if defined HACHIMIC_ROOT goto missing
if exist "%HM%\" goto missing
echo 群星学院 · 星奈调音室
echo 已有 HachiMic 时请按 N，把含 voice.cmd 的文件夹拖到此脚本上。
echo 可从 github.com/Hajimi0721owo/HachiMic 下载配套源码到本目录。
echo 此步仅解压源码，模型与配音环境由 HachiMic 另行提示。
choice /C YN /N /M "下载指定版本源码吗？ [Y/N] "
if errorlevel 2 goto end
if exist "HachiMic-download.zip" goto missing
curl.exe -fL --proto "=https" --proto-redir "=https" -o "HachiMic-download.zip" "https://github.com/Hajimi0721owo/HachiMic/archive/a94a86daede3f6c75086a75ed7f744fb7e78aa3a.zip"
if errorlevel 1 goto missing
mkdir "%HM%" || goto missing
tar.exe -xf "HachiMic-download.zip" --strip-components 1 -C "%HM%"
if errorlevel 1 goto missing
if not exist "%HM%\studio\torch_engine.py" goto missing
:found
if not exist "%HM%\voice.cmd" goto missing
set "HMDATA=%VOICE_HOME%"
if defined HMDATA goto check
set "HMDATA=%LOCALAPPDATA%\HachiMic"
if exist "%HMDATA%\tools\cli\Scripts\python.exe" goto check
if exist "%LOCALAPPDATA%\Voice Studio\tools\cli\Scripts\python.exe" set "HMDATA=%LOCALAPPDATA%\Voice Studio"
:check
set "CLI=%HMDATA%\tools\cli\Scripts\python.exe"
if not exist "%CLI%" goto install
if not exist "%HMDATA%\settings.json" goto install
echo 使用本机已安装的 HachiMic。首次加载可能需要几分钟。
"%CLI%" -I -X utf8 "%~dp0xingnai.py" "%HM%"
if errorlevel 1 goto fail
goto end
:install
echo 请在原版 HachiMic 中选择配音方案，核对用量后安装并保存音色。
echo 准备好之后请再次打开本脚本。仅背词无需听写、麦克风或账号。
choice /C YN /N /M "打开 HachiMic 原版安装菜单吗？ [Y/N] "
if errorlevel 2 goto end
pushd "%HM%"
call voice.cmd
popd
goto end
:missing
echo 未能载入 HachiMic。请把含 voice.cmd 的完整源码目录拖到本脚本。
:fail
pause
:end
popd
endlocal
