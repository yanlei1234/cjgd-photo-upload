@echo off
REM ============================================================
REM Windows 一键部署快捷方式
REM 需要安装 Git Bash
REM ============================================================

cd /d "D:\work\photo-upload-server"

REM 查找 Git Bash
set GIT_BASH=
for %%p in ("C:\Program Files\Git\bin\bash.exe" "%LOCALAPPDATA%\Programs\Git\bin\bash.exe") do (
    if exist %%p set GIT_BASH=%%p
)

if "%GIT_BASH%"=="" (
    echo [ERROR] 未找到 Git Bash，请先安装 Git for Windows
    echo 下载: https://git-scm.com/download/win
    pause
    exit /b 1
)

"%GIT_BASH%" -c "cd 'D:/work/photo-upload-server' && bash .codebuddy/skills/deploy-nestjs/scripts/deploy.sh"
pause
