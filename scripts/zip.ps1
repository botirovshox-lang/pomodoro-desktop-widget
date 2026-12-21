# Архив для релиза: папка Pomodoro с приложением внутри
$b = Join-Path $PSScriptRoot '..\dist\build' | Resolve-Path
Copy-Item (Join-Path $PSScriptRoot '..\LICENSE') "$b\Pomodoro-win32-x64\LICENSE-pomodoro.txt" -Force
if (Test-Path "$b\Pomodoro") { Remove-Item "$b\Pomodoro" -Recurse -Force }
Rename-Item "$b\Pomodoro-win32-x64" 'Pomodoro'; if (Test-Path "$b\Pomodoro-win-x64.zip") { Remove-Item "$b\Pomodoro-win-x64.zip" }
Add-Type -A System.IO.Compression.FileSystem
[IO.Compression.ZipFile]::CreateFromDirectory("$b\Pomodoro", "$b\Pomodoro-win-x64.zip", 'Optimal', $true)
