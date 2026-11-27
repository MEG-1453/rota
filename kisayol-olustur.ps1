# Masaüstüne "Rota" kısayolu ekler (Windows).
# Kullanım: powershell -ExecutionPolicy Bypass -File kisayol-olustur.ps1
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$desktop = [Environment]::GetFolderPath('Desktop')
$shell = New-Object -ComObject WScript.Shell
$lnk = $shell.CreateShortcut((Join-Path $desktop 'Rota.lnk'))
$lnk.TargetPath = Join-Path $root 'baslat.bat'
$lnk.WorkingDirectory = $root
$lnk.WindowStyle = 7
$lnk.IconLocation = (Join-Path $root 'public\rota.ico') + ',0'
$lnk.Description = 'Rota - kariyer ve başvuru takibi'
$lnk.Save()
Write-Host "Masaüstüne 'Rota' kısayolu eklendi."
