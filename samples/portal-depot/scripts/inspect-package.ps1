param(
  [string]$Package = (Join-Path $PSScriptRoot '..\sharepoint\solution\portal-debot.sppkg')
)
$ErrorActionPreference = 'Stop'
$file = Get-Item -LiteralPath $Package
Add-Type -AssemblyName System.IO.Compression.FileSystem
$archive = [System.IO.Compression.ZipFile]::OpenRead($file.FullName)
try {
  $entries = @($archive.Entries | Where-Object { $_.Length -gt 0 })
  $javascript = @($entries | Where-Object { $_.FullName -match '\.js$' })
  if ($javascript.Count -eq 0) { throw 'The package has no JavaScript assets.' }
  $requiredAssets = @('woff2', 'gif', 'svg', 'webp')
  foreach ($extension in $requiredAssets) {
    if (-not ($entries | Where-Object { $_.FullName -match "\.$extension$" })) {
      throw "Required .$extension assets are absent from the package."
    }
  }
  foreach ($entry in $javascript) {
    $reader = [System.IO.StreamReader]::new($entry.Open())
    try { $source = $reader.ReadToEnd() } finally { $reader.Dispose() }
    if ($source -match 'DEPOT_UX_FIXTURE_ONLY|localhost:4322|solution designs|createPreviewServices') {
      throw "Preview-only content leaked into $($entry.FullName)."
    }
  }
  $hashes = @{}
  foreach ($entry in $entries) {
    if ($entry.FullName -notmatch '\.(png|jpe?g|gif|webp|woff2|svg)$') { continue }
    $stream = $entry.Open()
    $sha = [System.Security.Cryptography.SHA256]::Create()
    try { $hash = [Convert]::ToHexString($sha.ComputeHash($stream)) }
    finally { $stream.Dispose(); $sha.Dispose() }
    if (-not $hashes.ContainsKey($hash)) { $hashes[$hash] = @() }
    $hashes[$hash] += $entry.FullName
  }
  $duplicates = @($hashes.GetEnumerator() | Where-Object { $_.Value.Count -gt 1 } |
    ForEach-Object { $_.Value -join ', ' })
  $jsBytes = ($javascript | Measure-Object -Property Length -Sum).Sum
  $largest = $javascript | Sort-Object Length -Descending | Select-Object -First 1
  [PSCustomObject]@{
    Package = $file.FullName
    Bytes = $file.Length
    SHA256 = (Get-FileHash -LiteralPath $file.FullName -Algorithm SHA256).Hash
    JavaScriptBytes = $jsBytes
    LargestEntry = $largest.FullName
    LargestEntryBytes = $largest.Length
    DuplicateMedia = $duplicates
    PackageBudgetExceeded = $file.Length -gt 10MB
    JavaScriptEntryBudgetExceeded = $largest.Length -gt 1MB
  } | ConvertTo-Json -Depth 4
} finally {
  $archive.Dispose()
}
