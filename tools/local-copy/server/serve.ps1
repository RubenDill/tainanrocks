# Serves a local copy of the class screen without Node, with the PowerShell every Windows has.
# "Open Tainan Squeeze (Windows).bat" runs it when Node isn't installed; by hand:
#
#   powershell -NoProfile -ExecutionPolicy Bypass -File server\serve.ps1 -Open
#
# The same as serve.mjs: static files, /api/state from the copied list of groups, read-only.
# Written for Windows PowerShell 5.1 (built into Windows 10 and 11) and PowerShell 7.
param([int]$Port = 8080, [switch]$Open)

$ErrorActionPreference = 'Stop'
$root = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..')).TrimEnd('\')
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
