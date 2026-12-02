# Windows launcher: Caddy in its own window, the Astro site in another.
# HTTPS is forwarded to the Node server at 127.0.0.1:4321.
# testsite.4eos.com uses a public certificate. IP addresses use a local
# certificate, because a hostname certificate cannot complete a handshake
# for an IP (Chrome reports that as ERR_SSL_PROTOCOL_ERROR).
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location -LiteralPath $root

$tools = Join-Path $root 'tools'
New-Item -ItemType Directory -Force -Path $tools | Out-Null
$logFile = Join-Path $tools 'start-site.log'
try { Start-Transcript -LiteralPath $logFile -Force | Out-Null } catch {}

trap {
  Write-Host ''
  Write-Host "start-site stopped: $($_.Exception.Message)" -ForegroundColor Red
  Write-Host $_.InvocationInfo.PositionMessage
  Write-Host "Log: $logFile"
  try { Stop-Transcript | Out-Null } catch {}
  exit 1
}

function Quote([string]$Text) { return "'" + ($Text -replace "'", "''") + "'" }
$powershellExe = Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\powershell.exe'

$appPort = 4321
$publicHost = 'testsite.4eos.com'
$minNode = [version]'22.0.0'

function Get-WindowsArch {
  if ($env:PROCESSOR_ARCHITECTURE -eq 'ARM64' -or $env:PROCESSOR_ARCHITEW6432 -eq 'ARM64') { return 'arm64' }
  if ($env:PROCESSOR_ARCHITECTURE -eq 'AMD64' -or $env:PROCESSOR_ARCHITEW6432 -eq 'AMD64') { return 'amd64' }
  return $null
}

function Test-WindowsExe([string]$Path, [string]$Arch) {
  if (-not (Test-Path -LiteralPath $Path)) { return $false }
  $stream = [System.IO.File]::Open($Path, 'Open', 'Read', 'ReadWrite')
  try {
    if ($stream.Length -lt 10MB) { return $false }
    $dos = New-Object byte[] 64
    if ($stream.Read($dos, 0, 64) -lt 64) { return $false }
    if ($dos[0] -ne 0x4D -or $dos[1] -ne 0x5A) { return $false }
    $peOffset = [BitConverter]::ToInt32($dos, 0x3C)
    if ($peOffset -lt 64 -or $peOffset -gt 1024) { return $false }
    $stream.Position = $peOffset
    $coff = New-Object byte[] 6
    if ($stream.Read($coff, 0, 6) -lt 6) { return $false }
    if ($coff[0] -ne 0x50 -or $coff[1] -ne 0x45) { return $false }
    $machine = [BitConverter]::ToUInt16($coff, 4)
    $expected = if ($Arch -eq 'arm64') { 0xAA64 } else { 0x8664 }
    return ($machine -eq $expected)
  } catch {
    return $false
  } finally {
    $stream.Close()
  }
}

function Find-Caddy([string]$Arch) {
  $paths = @()
  $cmd = Get-Command caddy.exe -ErrorAction SilentlyContinue
  if ($cmd -and $cmd.Source) { $paths += $cmd.Source }
  $paths += @(
    (Join-Path $root 'tools\caddy.exe'),
    (Join-Path $env:ProgramFiles 'Caddy\caddy.exe'),
    (Join-Path $env:LOCALAPPDATA 'Microsoft\WinGet\Links\caddy.exe')
  )
  if ($env:ChocolateyInstall) { $paths += (Join-Path $env:ChocolateyInstall 'bin\caddy.exe') }
  foreach ($path in ($paths | Select-Object -Unique)) {
    if (Test-WindowsExe $path $Arch) { return $path }
  }
  return $null
}

function Save-Caddy([string]$Destination, [string]$Arch) {
  $dir = Split-Path -Parent $Destination
  New-Item -ItemType Directory -Force -Path $dir | Out-Null
  $temp = "$Destination.download"
  if (Test-Path -LiteralPath $temp) { Remove-Item -LiteralPath $temp -Force }
  $curl = Join-Path $env:SystemRoot 'System32\curl.exe'
  if (-not (Test-Path -LiteralPath $curl)) { throw 'Windows curl.exe was not found.' }
  & $curl -fL --retry 3 --output $temp "https://caddyserver.com/api/download?os=windows&arch=$Arch"
  if ($LASTEXITCODE -ne 0) { throw "Could not download caddy.exe (curl exit $LASTEXITCODE)." }
  if (-not (Test-WindowsExe $temp $Arch)) {
    Remove-Item -LiteralPath $temp -Force -ErrorAction SilentlyContinue
    throw 'The download is not a usable Windows caddy.exe.'
  }
  if (Test-Path -LiteralPath $Destination) { Remove-Item -LiteralPath $Destination -Force }
  Move-Item -LiteralPath $temp -Destination $Destination
  Unblock-File -LiteralPath $Destination
}

$node = Get-Command node.exe -ErrorAction SilentlyContinue
if (-not $node) {
  Write-Host 'Node.js was not found. Install Node.js 22 or newer, open a new Command Prompt, and run start-site.bat:'
  Write-Host '  winget install -e --id OpenJS.NodeJS.LTS'
  exit 1
}
$nodeVersion = [version]((& node.exe -v).Trim().TrimStart('v'))
if ($nodeVersion -lt $minNode) {
  Write-Host "Node.js $nodeVersion is too old. This site needs Node.js $minNode or newer."
  exit 1
}

$astroBin = Join-Path $root 'node_modules\astro\astro.js'
$lockFile = Join-Path $root 'package-lock.json'
$installedLock = Join-Path $root 'node_modules\.package-lock.json'
$needsInstall = -not (Test-Path -LiteralPath $astroBin) -or -not (Test-Path -LiteralPath $installedLock)
if (-not $needsInstall) {
  $needsInstall = (Get-Item -LiteralPath $lockFile).LastWriteTimeUtc -gt (Get-Item -LiteralPath $installedLock).LastWriteTimeUtc
}
if ($needsInstall) {
  Write-Host 'Installing dependencies...'
  & npm.cmd ci
  if ($LASTEXITCODE -ne 0) {
    Write-Host 'npm ci failed. Read the messages above, then run start-site.bat again.'
    exit 1
  }
}

$busy = Get-NetTCPConnection -LocalPort $appPort -State Listen -ErrorAction SilentlyContinue
if ($busy) {
  Write-Host "Port $appPort is already in use. Close the other site window, then run start-site.bat again."
  exit 1
}

$arch = Get-WindowsArch
if (-not $arch) {
  Write-Host 'Caddy needs 64-bit Windows.'
  exit 1
}

$localCaddy = Join-Path $root 'tools\caddy.exe'
if ((Test-Path -LiteralPath $localCaddy) -and -not (Test-WindowsExe $localCaddy $arch)) {
  Remove-Item -LiteralPath $localCaddy -Force
}

function Test-CaddyRuns([string]$Path) {
  & $Path version | Out-Host
  return ($LASTEXITCODE -eq 0)
}

$caddy = Find-Caddy $arch
if ($caddy) { $caddy = (Resolve-Path -LiteralPath $caddy).Path }
if ($caddy -and -not (Test-CaddyRuns $caddy)) {
  if ($caddy.StartsWith($root, [System.StringComparison]::OrdinalIgnoreCase)) {
    Remove-Item -LiteralPath $caddy -Force
  }
  $caddy = $null
}
if (-not $caddy) {
  $caddy = $localCaddy
  Write-Host 'Downloading caddy.exe...'
  Save-Caddy $caddy $arch
  if (-not (Test-CaddyRuns $caddy)) {
    Write-Host 'Windows refused to start caddy.exe. Install it, then run start-site.bat again:'
    Write-Host '  winget install -e --id CaddyServer.Caddy'
    exit 1
  }
}

function Get-ProxyNames {
  $names = New-Object System.Collections.Generic.List[string]
  foreach ($name in @('localhost', '127.0.0.1')) { [void]$names.Add($name) }
  try {
    Get-NetIPAddress -AddressFamily IPv4 -ErrorAction Stop | ForEach-Object {
      $ip = $_.IPAddress
      if ($ip -and $ip -notlike '127.*' -and $ip -notlike '169.254.*' -and $ip -ne '0.0.0.0') {
        [void]$names.Add($ip)
      }
    }
  } catch {
    Write-Host 'Could not list LAN addresses. HTTPS on this PC is still available at https://localhost.'
  }
  return @($names | Select-Object -Unique)
}

function Get-DefaultLanIPv4 {
  try {
    $configs = @(Get-NetIPConfiguration -ErrorAction Stop | Where-Object {
      $_.IPv4DefaultGateway -and $_.NetAdapter.Status -eq 'Up'
    })
    foreach ($cfg in $configs) {
      $addr = @($cfg.IPv4Address) | Where-Object {
        $_.IPAddress -and $_.IPAddress -notlike '127.*' -and $_.IPAddress -notlike '169.254.*'
      } | Select-Object -First 1
      if ($addr) { return $addr.IPAddress }
    }
  } catch {}
  return $null
}

function Get-PublicIPv4 {
  $curl = Join-Path $env:SystemRoot 'System32\curl.exe'
  if (-not (Test-Path -LiteralPath $curl)) { return $null }
  try { $ip = (& $curl -4 -fsS --max-time 8 'https://api.ipify.org').Trim() } catch { return $null }
  if ($ip -match '^\d{1,3}(\.\d{1,3}){3}$') { return $ip }
  return $null
}

$proxyNames = @(Get-ProxyNames)
$lanIp = Get-DefaultLanIPv4
if (-not $lanIp) {
  $lanIp = @($proxyNames | Where-Object { $_ -like '*.*.*.*' -and $_ -notlike '127.*' }) | Select-Object -First 1
}
$publicIp = Get-PublicIPv4
if ($publicIp -and $proxyNames -notcontains $publicIp) { $proxyNames += $publicIp }
$internalNames = @($proxyNames | Where-Object { $_ -and $_ -ne $publicHost })

$caddyConfig = Join-Path $tools 'Caddyfile'
$internalSites = ($internalNames -join ', ')
$upstream = "127.0.0.1:$appPort"
# No default_sni. A browser opening https://<ip> sends no server name, and a
# hostname default makes Caddy abort the handshake (ERR_SSL_PROTOCOL_ERROR).
@(
  '{'
  "`temail helpdesk@4eos.com"
  '}'
  ''
  "$publicHost {"
  "`tencode zstd gzip"
  "`treverse_proxy $upstream"
  '}'
  ''
  "$internalSites {"
  "`ttls internal"
  "`tencode zstd gzip"
  "`treverse_proxy $upstream"
  '}'
) | Set-Content -LiteralPath $caddyConfig -Encoding ascii

Write-Host 'Trusting the local HTTPS certificate. Windows may ask for approval.'
& $caddy trust
if ($LASTEXITCODE -ne 0) {
  Write-Host 'The certificate was not added. https://localhost still opens, and the browser will warn until an Administrator window runs: caddy trust'
}

foreach ($port in @(80, 443)) {
  $listeners = @(Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue)
  foreach ($ownerId in @($listeners | ForEach-Object { $_.OwningProcess } | Select-Object -Unique)) {
    $proc = Get-Process -Id $ownerId -ErrorAction SilentlyContinue
    $name = if ($proc) { $proc.ProcessName } else { "PID $ownerId" }
    if ($name -eq 'caddy') {
      Write-Host "Stopping the Caddy from an earlier run (port $port)..."
      Stop-Process -Id $ownerId -Force
      Start-Sleep -Milliseconds 500
    } else {
      Write-Host "Port $port is already in use by $name (PID $ownerId). Close it, then run start-site.bat again."
      exit 1
    }
  }
}

$caddyCommand = "& $(Quote $caddy) run --config $(Quote $caddyConfig); Write-Host ''; Write-Host ('Caddy stopped (exit ' + `$LASTEXITCODE + '). Read the messages above.') -ForegroundColor Red"
$serverCommand = "Set-Location -LiteralPath $(Quote $root); `$env:ALLOW_PLACEHOLDERS='true'; `$env:MAIL_PROVIDER='log'; `$env:HOST='127.0.0.1'; `$env:PORT='$appPort'; `$env:TRUST_PROXY='true'; `$env:SITE_URL='https://$publicHost'; npm.cmd run build; if (`$LASTEXITCODE -ne 0) { Write-Host 'Build failed. Read the messages above.' -ForegroundColor Red } else { npm.cmd run preview }"
Start-Process -FilePath $powershellExe -WorkingDirectory $root -ArgumentList @('-NoExit', '-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', $caddyCommand)
Start-Process -FilePath $powershellExe -WorkingDirectory $root -ArgumentList @('-NoExit', '-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', $serverCommand)

Write-Host 'Opened Caddy and the site. The first build takes a minute.'
Write-Host "Public site: https://$publicHost"
Write-Host 'On this network:'
if ($lanIp) { Write-Host "  https://$lanIp" }
if ($publicIp -and $publicIp -ne $lanIp) { Write-Host "  https://$publicIp" }
Write-Host '  https://localhost'
Write-Host "Caddy forwards HTTPS to 127.0.0.1:$appPort. The router must forward external TCP 443 to this PC's port 443, not to port $appPort."
Write-Host "Port $appPort speaks plain HTTP. Pointing HTTPS at it causes ERR_SSL_PROTOCOL_ERROR."
try { Stop-Transcript | Out-Null } catch {}
