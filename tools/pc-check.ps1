# Read-only check before a Bloxcity render on the shared Windows PC ("madsifr"). It changes nothing and stops nothing.
#   powershell -ExecutionPolicy Bypass -File tools\pc-check.ps1
#   powershell -ExecutionPolicy Bypass -File tools\pc-check.ps1 -StatusDir "$env:OneDrive\Afgiftsklage"
# Why: the same PC runs the Afgiftsklage render queue (Blender Cycles jobs of many hours). Two jobs on one GPU slow both
# and can crash Blender. Ends with GO or WAIT and the reasons. WAIT means: ask Mads before starting, never kill his jobs.
param([string]$StatusDir = "$env:OneDrive\Afgiftsklage", [int]$MinFreeGB = 20)

$wait = @(); $note = @()

# 1. GPU load and who is on it
$smi = Get-Command nvidia-smi -ErrorAction SilentlyContinue
if ($smi) {
  $q = & nvidia-smi --query-gpu=name,utilization.gpu,memory.used,memory.total,driver_version --format=csv,noheader,nounits
  $g = $q.Split(',') | ForEach-Object { $_.Trim() }
  Write-Host ("GPU: {0}, load {1} %, memory {2}/{3} MB, driver {4}" -f $g[0], $g[1], $g[2], $g[3], $g[4])
  if ([int]$g[1] -gt 30) { $wait += "GPU is $($g[1]) % busy" }
  $apps = & nvidia-smi --query-compute-apps=process_name,used_memory --format=csv,noheader 2>$null
  if ($apps) { Write-Host "GPU compute apps:"; $apps | ForEach-Object { Write-Host "  $_" } }
} else { $note += "nvidia-smi not found: GPU load unknown" }

# 2. Processes that mean another render is running, or that eat GPU time
$busy = Get-Process -ErrorAction SilentlyContinue | Where-Object { $_.ProcessName -match '^(blender|ffmpeg)$' }
foreach ($p in $busy) { $wait += "$($p.ProcessName) is running (pid $($p.Id)): probably an Afgiftsklage job" }
$hogs = Get-Process -ErrorAction SilentlyContinue | Where-Object { $_.ProcessName -match '^(wallpaper32|wallpaper64|Medal|MedalEncoder)$' }
foreach ($p in $hogs) { $note += "$($p.ProcessName) is running: it takes ~11-25 % of the GPU, ask Mads to close it before a long render" }
$nodes = Get-Process node -ErrorAction SilentlyContinue
if ($nodes) { $note += "$($nodes.Count) node process(es) running: check no other Bloxcity render is on (render-video.mjs uses port 4599, two renders clash)" }

# 3. Status files from the other project's render queue (JSON written every ~2 min while a job runs)
if (Test-Path $StatusDir) {
  Get-ChildItem $StatusDir -Recurse -Filter '*status*.json' -ErrorAction SilentlyContinue |
    Where-Object { $_.LastWriteTime -gt (Get-Date).AddMinutes(-10) } | ForEach-Object {
      try { $j = Get-Content $_.FullName -Raw | ConvertFrom-Json } catch { $j = $null }
      if ($j -and $j.stage -notin @('done', 'paused', 'failed')) { $wait += "live job in $($_.Name): $($j.job) $($j.stage) $($j.percent) %" }
    }
}

# 4. Disk
$drive = Get-PSDrive -Name C -ErrorAction SilentlyContinue
if ($drive) { $free = [math]::Round($drive.Free / 1GB); Write-Host "C: free $free GB"; if ($free -lt $MinFreeGB) { $wait += "only $free GB free on C: (frames for a 50 s Short need ~4 GB)" } }

foreach ($n in $note) { Write-Host "note: $n" }
if ($wait.Count) { Write-Host "WAIT"; foreach ($w in $wait) { Write-Host " - $w" }; Write-Host "Ask Mads before rendering. Never stop his jobs."; exit 1 }
Write-Host "GO: no other render found. Render with --status so Mads can watch it, and keep it pausable (STOP file)."
exit 0
