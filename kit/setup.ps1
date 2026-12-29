$ErrorActionPreference='Stop'
$ext=Read-Host 'Chrome extension ID (32 letters)'
if($ext -cnotmatch '^[a-p]{32}$'){throw 'Invalid extension ID'}
$server=Read-Host 'SMTP hostname (STARTTLS on 587)'
if($server -notmatch '^[a-zA-Z0-9.-]+\.[a-zA-Z]+$'){throw 'Invalid host'}
$from=Read-Host 'Email address'
if(([Net.Mail.MailAddress]::new($from)).Address -ne $from){throw 'Invalid sender'}
$secret=Read-Host 'SMTP authorization code' -AsSecureString
if(!$secret.Length){throw 'Missing code'}
$dir=Join-Path $env:LOCALAPPDATA 'InternKit'
New-Item -ItemType Directory -Force -Path $dir|Out-Null
Copy-Item -LiteralPath "$PSScriptRoot\mail.ps1","$PSScriptRoot\mail.cmd" -Destination $dir -Force
@{server=$server;from=$from;secret=($secret|ConvertFrom-SecureString)}|ConvertTo-Json|Set-Content "$dir\account.json" -Encoding UTF8
$obj=@{name='cn.internkit.mail';description='InternKit SMTP';path="$dir\mail.cmd";type='stdio';allowed_origins=@("chrome-extension://$ext/")}
[IO.File]::WriteAllText("$dir\host.json",($obj|ConvertTo-Json),[Text.UTF8Encoding]::new($false))
$key='HKCU:\Software\Google\Chrome\NativeMessagingHosts\cn.internkit.mail'
New-Item -Path $key -Force |Out-Null
Set-Item -Path $key -Value "$dir\host.json"
Write-Host 'Installed for current user.'
