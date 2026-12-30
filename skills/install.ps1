param([string[]]$Roots)
$ErrorActionPreference='Stop'
if(!$Roots){
 $Roots=@("$HOME\.dsh\skills","$HOME\.codex\skills") | Where-Object {Test-Path (Split-Path $_)}
}
if(!$Roots){throw 'Specify a skills folder with -Roots'}
$source=Join-Path $PSScriptRoot 'job-mail-batch'
foreach($root in $Roots){
 $dest=Join-Path $root 'job-mail-batch'
 if(Test-Path $dest){Write-Host "Already present, skipped: $dest";continue}
 New-Item -ItemType Directory -Force -Path $root | Out-Null
 Copy-Item -LiteralPath $source -Destination $dest -Recurse
 if(!(Test-Path "$dest\SKILL.md")){throw "Installation failed: $dest"}
 Write-Host "Installed: $dest"
}
Write-Host 'Restart your client. Python 3.9+ is required for the mail commands.'
