param([switch]$SelfTest)
$ErrorActionPreference='Stop'
$r=[IO.BinaryReader]::new([Console]::OpenStandardInput())
$w=[IO.BinaryWriter]::new([Console]::OpenStandardOutput())
$result=@{ok=$false}
try{
 $n=$r.ReadInt32()
 if($n -lt 2 -or $n -gt 2700000){throw 'size'}
 $req=[Text.Encoding]::UTF8.GetString($r.ReadBytes($n))|ConvertFrom-Json
 if($SelfTest){$cfg=@{from='test@example.org'}}else{$cfg=Get-Content -Raw -Encoding UTF8 "$PSScriptRoot\account.json"|ConvertFrom-Json}
 if($req.check){$result=@{from=$cfg.from}}
 else{
  if($req.from -ne $cfg.from -or $req.to -notmatch '^[\w.+-]+@[\w.-]+\.[a-z]{2,}$' -or $req.subject -match '[\r\n]'){throw 'bad fields'}
  $bytes=[Convert]::FromBase64String($req.pdf)
  if($bytes.Length -gt 1800000 -or [Text.Encoding]::ASCII.GetString($bytes,0,5) -ne '%PDF-'){throw 'bad attachment'}
  $mail=[Net.Mail.MailMessage]::new($cfg.from,$req.to,$req.subject,$req.body)
  $mail.SubjectEncoding=[Text.Encoding]::UTF8
  $mail.BodyEncoding=[Text.Encoding]::UTF8
  $mail.Attachments.Add([Net.Mail.Attachment]::new([IO.MemoryStream]::new($bytes),'Resume.pdf','application/pdf'))
  if(!$SelfTest){
   $client=[Net.Mail.SmtpClient]::new($cfg.server,587)
   $client.EnableSsl=$true
   $client.Timeout=30000
   $client.Credentials=[Net.NetworkCredential]::new($cfg.from,($cfg.secret|ConvertTo-SecureString))
   $client.Send($mail)
  }
  $result=@{ok=$true;attachments=$mail.Attachments.Count;size=$bytes.Length}
 }
}catch{$result=@{ok=$false}}finally{
 if($client){$client.Dispose()}
 if($mail){$mail.Dispose()}
}
$b=[Text.Encoding]::UTF8.GetBytes(($result|ConvertTo-Json -Compress))
$w.Write([int]$b.Length)
$w.Write($b)
$w.Flush()
