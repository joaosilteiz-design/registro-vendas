@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo.
echo === Registro de Vendas: gerando o instalador ===
echo.
where node >nul 2>nul || (echo O Node.js nao esta instalado. Baixe em https://nodejs.org ^(versao LTS^), instale e rode este arquivo de novo. & pause & exit /b 1)
echo [1/2] Baixando as ferramentas (so demora na primeira vez)...
call npm install || goto erro
echo.
echo [2/2] Montando o instalador...
call npm run dist || goto erro
echo.
echo PRONTO! O instalador esta na pasta "dist".
start "" "%~dp0dist"
pause
exit /b 0
:erro
echo.
echo Algo deu errado. Tire um print desta janela e me mande.
pause
exit /b 1
