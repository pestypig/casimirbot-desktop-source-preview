param(
  [Parameter(Mandatory = $true)][string]$ReleaseDirectory,
  [Parameter(Mandatory = $true)][string]$PublisherName,
  [Parameter(Mandatory = $true)][string]$ReceiptPath
)

$releaseRoot = [System.IO.Path]::GetFullPath($ReleaseDirectory)
if (-not (Test-Path -LiteralPath $releaseRoot -PathType Container)) {
  throw "Release directory does not exist: $releaseRoot"
}

$executables = @(Get-ChildItem -LiteralPath $releaseRoot -File -Filter '*.exe')
if ($executables.Count -lt 1) {
  throw "No Windows executable artifacts found in $releaseRoot"
}

$receipts = foreach ($file in $executables) {
  $hashBefore = (Get-FileHash -LiteralPath $file.FullName -Algorithm SHA256).Hash.ToLowerInvariant()
  $signature = Get-AuthenticodeSignature -LiteralPath $file.FullName
  $hashAfter = (Get-FileHash -LiteralPath $file.FullName -Algorithm SHA256).Hash.ToLowerInvariant()
  if ($hashBefore -ne $hashAfter) {
    throw "Executable changed during Authenticode verification: $($file.Name)"
  }
  $subject = $signature.SignerCertificate.Subject
  if ($signature.Status -ne [System.Management.Automation.SignatureStatus]::Valid) {
    throw "Authenticode signature is not valid for $($file.Name): $($signature.Status)"
  }
  $nameType = [System.Security.Cryptography.X509Certificates.X509NameType]::SimpleName
  $commonName = $signature.SignerCertificate.GetNameInfo($nameType, $false)
  $expectedName = $PublisherName.Trim()
  $actualName = if ($expectedName.Contains('=')) { $subject } else { $commonName }
  if (-not [string]::Equals($actualName, $expectedName, [System.StringComparison]::OrdinalIgnoreCase)) {
    throw "Signer identity for $($file.Name) does not exactly match the configured publisher name"
  }
  [ordered]@{
    file = $file.Name
    sha256 = $hashAfter
    status = [string]$signature.Status
    signer_subject = $subject
    signer_thumbprint = $signature.SignerCertificate.Thumbprint
    timestamp_subject = $signature.TimeStamperCertificate.Subject
  }
}

$receipt = [ordered]@{
  schema = 'casimir_desktop_authenticode_receipt/1'
  publisher_name = $PublisherName
  files = @($receipts)
}
$receiptDirectory = Split-Path -Parent ([System.IO.Path]::GetFullPath($ReceiptPath))
if ($receiptDirectory) {
  New-Item -ItemType Directory -Path $receiptDirectory -Force | Out-Null
}
$receipt | ConvertTo-Json -Depth 6 | Set-Content -LiteralPath $ReceiptPath -Encoding utf8
Write-Output "[desktop-authenticode] PASS files=$($executables.Count) publisher=$PublisherName"
