<#
.SYNOPSIS
  Deploys the latest COMMITTED state of the main branch to Vercel production from a clean
  worktree (C:\dev\iu-release), so half-finished edits in C:\dev\interactup never ship.
#>
$ErrorActionPreference = 'Stop'
$release = 'C:\dev\iu-release'
Push-Location $release
try {
  git checkout -q -f --detach main
  git log --oneline -1
  $out = cmd /c "npx --yes vercel deploy --prod --yes 2>&1" | Out-String
  if ($LASTEXITCODE -ne 0) { Write-Host $out; throw 'vercel deploy failed.' }
  $r = Invoke-WebRequest 'https://interactup-woad.vercel.app/' -UseBasicParsing -TimeoutSec 30
  Write-Host "Live: https://interactup-woad.vercel.app ($($r.StatusCode))"
} finally { Pop-Location }
