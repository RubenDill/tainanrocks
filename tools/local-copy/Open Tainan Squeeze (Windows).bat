@echo off
rem Double-click to open the local copy of Tainan Squeeze in your browser (Windows).
rem It goes in the copy's folder, next to index.html. Keep the window that opens while you use the
rem page; close it to stop. It uses Node.js if the computer has it, and otherwise the PowerShell
rem built into Windows, with the small server at the bottom of this file: nothing to install.
title Tainan Squeeze (local copy)
cd /d "%~dp0"
if not exist "index.html" goto notcopy
set "TSQ_ROOT=%~dp0"
set "TSQ_SELF=%~f0"
where node >nul 2>nul
if errorlevel 1 goto powershell
if not exist "server\serve.mjs" goto powershell
node server\serve.mjs --open
goto stopped
:powershell
powershell -NoProfile -ExecutionPolicy Bypass -Command "$t = [IO.File]::ReadAllText($env:TSQ_SELF); $m = '#' + '--- PowerShell server ---'; Invoke-Expression $t.Substring($t.IndexOf($m))"
goto stopped
:notcopy
echo This file belongs in the folder of the Tainan Squeeze copy, next to index.html.
:stopped
echo.
echo The server has stopped.
pause
goto :eof

#--- PowerShell server ---
# Run by the line above when Node isn't installed (cmd never reads past "goto :eof").
# Static files, /api/state from the copied list of groups, read-only; for Windows PowerShell 5.1+.
$Port = 8080
$Open = $true
$ErrorActionPreference = 'Stop'
$root = [System.IO.Path]::GetFullPath($env:TSQ_ROOT).TrimEnd('\')
$rootSlash = $root + '\'
$types = @{
  '.html' = 'text/html; charset=utf-8'; '.js' = 'text/javascript; charset=utf-8'; '.mjs' = 'text/javascript; charset=utf-8'
  '.css' = 'text/css; charset=utf-8'; '.json' = 'application/json'; '.wasm' = 'application/wasm'
  '.svg' = 'image/svg+xml'; '.png' = 'image/png'; '.jpg' = 'image/jpeg'; '.woff2' = 'font/woff2'; '.woff' = 'font/woff'
  '.ttf' = 'font/ttf'; '.txt' = 'text/plain; charset=utf-8'; '.3dm' = 'application/octet-stream'
}

# The first free port from $Port on (a localhost address needs no administrator rights).
$listener = $null
for ($p = $Port; $p -lt $Port + 20; $p++) {
  $try = New-Object System.Net.HttpListener
  $try.Prefixes.Add("http://localhost:$p/")
  try { $try.Start(); $listener = $try; $Port = $p; break } catch { $try.Close() }
}
if (-not $listener) { Write-Host "Could not start the server: no free port from $Port on."; exit 1 }

$url = "http://localhost:$Port/"
Write-Host "Tainan Squeeze (local copy) is at $url"
Write-Host 'Keep this window open while you use it; close it (or press Ctrl+C) to stop.'
if ($Open) { Start-Process $url }

function Send-Text($res, [int]$status, [string]$type, [string]$text) {
  $bytes = [System.Text.Encoding]::UTF8.GetBytes($text)
  $res.StatusCode = $status
  $res.ContentType = $type
  $res.ContentLength64 = $bytes.Length
  $res.OutputStream.Write($bytes, 0, $bytes.Length)
}

try {
  while ($listener.IsListening) {
    $ctx = $listener.GetContext()
    $req = $ctx.Request
    $res = $ctx.Response
    try {
      $res.Headers['Cache-Control'] = 'no-store'
      $path = [System.Uri]::UnescapeDataString($req.Url.AbsolutePath)
      if ($path.StartsWith('/api/') -and $path -ne '/api/state') {
        Send-Text $res 403 'application/json' '{"error":"This is a read-only local copy: publish and manage on the live site."}'
      } elseif ($req.HttpMethod -ne 'GET' -and $req.HttpMethod -ne 'HEAD') {
        Send-Text $res 405 'text/plain' 'Read-only copy'
      } else {
        if ($path -eq '/') { $path = '/index.html' }
        $file = [System.IO.Path]::GetFullPath((Join-Path $root ($path.TrimStart('/') -replace '/', '\')))
        if (-not $file.StartsWith($rootSlash, [System.StringComparison]::OrdinalIgnoreCase)) {
          Send-Text $res 403 'text/plain' 'Forbidden'
        } elseif (-not [System.IO.File]::Exists($file)) {
          Send-Text $res 404 'text/plain' 'Not found'
        } else {
          $ext = [System.IO.Path]::GetExtension($file).ToLower()
          if ($path -eq '/api/state') { $type = 'application/json' }
          elseif ($types.ContainsKey($ext)) { $type = $types[$ext] }
          else { $type = 'application/octet-stream' }
          $res.ContentType = $type
          $fs = [System.IO.File]::OpenRead($file)
          try {
            $res.ContentLength64 = $fs.Length
            if ($req.HttpMethod -eq 'GET') { $fs.CopyTo($res.OutputStream) }
          } finally { $fs.Close() }
        }
      }
    } catch {
      # The browser went away mid-file: nothing to do but carry on.
    } finally {
      try { $res.Close() } catch { }
    }
  }
} finally {
  $listener.Stop()
  $listener.Close()
}
