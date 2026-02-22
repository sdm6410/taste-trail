$port = 5174
$pids = @()
try {
  if (Get-Command Get-NetTCPConnection -ErrorAction SilentlyContinue) {
    $pids = Get-NetTCPConnection -LocalPort $port -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess
  } else {
    $line = (netstat -ano | Select-String ":$port" | Select-Object -First 1)
    if ($line) { $pids = @(($line -split '\s+')[-1]) }
  }
} catch {
  Write-Output "Error while checking port: $_"
}
if ($pids -and $pids.Count -gt 0) {
  foreach ($killPid in $pids) {
    Write-Output "Killing PID $killPid"
    Stop-Process -Id $killPid -Force -ErrorAction SilentlyContinue
  }
} else {
  Write-Output "No process on port $port"
}
