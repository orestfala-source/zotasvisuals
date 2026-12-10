


const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const PS = String.raw`
param([string]$Dir)
$ErrorActionPreference = 'SilentlyContinue'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
Add-Type -AssemblyName System.Runtime.WindowsRuntime
Add-Type -AssemblyName System.Drawing
$asTask = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation${'`'}1' })[0]
function Await($op, $type) { $t = $asTask.MakeGenericMethod($type).Invoke($null, @($op)); $t.Wait(-1) | Out-Null; $t.Result }
[Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager, Windows.Media.Control, ContentType = WindowsRuntime] | Out-Null
$mgr = Await ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager]::RequestAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager])
$json = Join-Path $Dir 'zontas-media.json'
$cover = Join-Path $Dir 'zontas-media-cover.png'
$cmd = Join-Path $Dir 'zontas-media-cmd.txt'
$utf8 = New-Object System.Text.UTF8Encoding $false
$lastKey = ''
while ($true) {
  try {
    $s = $mgr.GetCurrentSession()
    if ($s -ne $null -and (Test-Path $cmd)) {
      $c = (Get-Content $cmd -Raw).Trim(); Remove-Item $cmd -Force
      if ($c -eq 'toggle') { Await ($s.TryTogglePlayPauseAsync()) ([bool]) | Out-Null }
      elseif ($c -eq 'next') { Await ($s.TrySkipNextAsync()) ([bool]) | Out-Null }
      elseif ($c -eq 'prev') { Await ($s.TrySkipPreviousAsync()) ([bool]) | Out-Null }
    }
    if ($s -eq $null) {
      [IO.File]::WriteAllText($json, '{"has":false}', $utf8)
    } else {
      $p = Await ($s.TryGetMediaPropertiesAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties])
      $tl = $s.GetTimelineProperties()
      $playing = $s.GetPlaybackInfo().PlaybackStatus.ToString() -eq 'Playing'
      $key = "$($p.Title)|$($p.Artist)"
      if ($key -ne $lastKey) {
        $lastKey = $key
        Remove-Item $cover -Force
        try {
          $q = [uri]::EscapeDataString("$($p.Artist) $($p.Title)")
          $r = Invoke-RestMethod "https://itunes.apple.com/search?term=$q&entity=song&limit=1" -TimeoutSec 5
          $u = $r.results[0].artworkUrl100
          if ($u) {
            $u = $u -replace '100x100bb', '256x256bb'
            $tmpImg = "$cover.jpg"
            Invoke-WebRequest $u -OutFile $tmpImg -UseBasicParsing -TimeoutSec 6
            $img = [System.Drawing.Image]::FromFile($tmpImg)
            $bmp = New-Object System.Drawing.Bitmap 128, 128
            $g = [System.Drawing.Graphics]::FromImage($bmp)
            $g.InterpolationMode = 'HighQualityBicubic'
            $g.DrawImage($img, 0, 0, 128, 128)
            $bmp.Save($cover, [System.Drawing.Imaging.ImageFormat]::Png)
            $g.Dispose(); $bmp.Dispose(); $img.Dispose()
            Remove-Item $tmpImg -Force
          }
        } catch {}
      }
      $o = [ordered]@{
        has = $true; playing = $playing; title = "$($p.Title)"; artist = "$($p.Artist)"; album = "$($p.AlbumTitle)"
        app = "$($s.SourceAppUserModelId)"; pos = $tl.Position.TotalSeconds; dur = $tl.EndTime.TotalSeconds
        at = $tl.LastUpdatedTime.ToUnixTimeMilliseconds(); now = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
        cover = (Test-Path $cover); key = $key
      }
      $tmp = "$json.tmp"
      [IO.File]::WriteAllText($tmp, ($o | ConvertTo-Json -Compress), $utf8)
      Move-Item $tmp $json -Force
    }
  } catch {}
  Start-Sleep -Milliseconds 800
}
`;

let proc = null;

function start(gameDir) {
  if (process.platform !== 'win32' || proc) return;
  try {
    fs.mkdirSync(gameDir, { recursive: true });
    const script = path.join(os.tmpdir(), 'zontas-media.ps1');
    fs.writeFileSync(script, '﻿' + PS, 'utf8');
    proc = spawn('powershell.exe',
      ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-WindowStyle', 'Hidden', '-File', script, '-Dir', gameDir],
      { windowsHide: true, stdio: 'ignore' });
    proc.on('exit', () => { proc = null; });
  } catch (e) {
    console.error('[media]', e);
    proc = null;
  }
}

function stop() {
  if (proc) { try { proc.kill(); } catch {} proc = null; }
}

module.exports = { start, stop };
