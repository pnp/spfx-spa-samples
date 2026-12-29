$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
$root = Split-Path -Parent $PSScriptRoot
$config = Get-Content -LiteralPath (Join-Path $root 'config\package-solution.json') -Raw | ConvertFrom-Json
$package = Join-Path (Join-Path $root 'sharepoint') $config.paths.zippedPackage.Replace('/', '\')
$archive = [System.IO.Compression.ZipFile]::OpenRead($package)
try {
    $javascript = @($archive.Entries | Where-Object FullName -Match 'ClientSideAssets/.+\.js$')
    if ($javascript.Count -eq 0) { throw 'The package has no production JavaScript.' }
    $text = ''
    foreach ($entry in $javascript) {
        if ($entry.Name -notmatch '_[a-f0-9]+\.js$') { throw "Unhashed development JavaScript: $($entry.Name)" }
        $reader = [System.IO.StreamReader]::new($entry.Open())
        try { $text += $reader.ReadToEnd() } finally { $reader.Dispose() }
    }
    foreach ($marker in @('LOCAL FIXTURE REVIEW', 'Simulated review-only REST failure', 'http://127.0.0.1:4317', 'LIVE_INTEGRATION_TEST_ONLY', 'ClosingBellLive')) {
        if ($text.Contains($marker)) { throw "Review-only code leaked into the package: $marker" }
    }
    if (-not $text.Contains('SIL OPEN FONT LICENSE')) { throw 'The packaged font license is missing.' }
    $media = @($archive.Entries | Where-Object FullName -Match 'ClientSideAssets/.+\.(svg|gif|png|ttf)$')
    $hashes = @{}
    foreach ($entry in $media) {
        $stream = $entry.Open()
        $sha = [System.Security.Cryptography.SHA256]::Create()
        try { $hash = [BitConverter]::ToString($sha.ComputeHash($stream)) } finally { $stream.Dispose(); $sha.Dispose() }
        if ($hashes.ContainsKey($hash)) { throw "Duplicated media: $($entry.Name) and $($hashes[$hash])" }
        $hashes[$hash] = $entry.Name
    }
    foreach ($extension in @('ttf', 'gif', 'png', 'svg')) {
        if (-not ($media | Where-Object Name -Match "\.$extension$")) { throw "Required packaged asset type missing: $extension" }
    }
    $largest = ($javascript | Sort-Object Length -Descending | Select-Object -First 1).Length
    $packageStream = [System.IO.File]::OpenRead($package)
    $packageSha = [System.Security.Cryptography.SHA256]::Create()
    try { $packageHash = [BitConverter]::ToString($packageSha.ComputeHash($packageStream)).Replace('-', '') }
    finally { $packageStream.Dispose(); $packageSha.Dispose() }
    $evidence = [ordered]@{
        createdAt = [DateTime]::UtcNow.ToString('o')
        package = $package
        version = $config.solution.version
        sha256 = $packageHash
        bytes = (Get-Item -LiteralPath $package).Length
        javascriptFiles = $javascript.Count
        javascriptBytes = ($javascript | Measure-Object Length -Sum).Sum
        largestJavascriptBytes = $largest
        mediaFiles = $media.Count
        duplicateMedia = 0
        media = @($media | ForEach-Object { @{ name = $_.Name; bytes = $_.Length } })
        reviewCodeExcluded = $true
        fontLicenseIncluded = $true
        tenantValidated = $false
        investigationFlags = @(
            if ($largest -gt 1MB) { 'JavaScript entry exceeds 1 MiB raw' }
            if ((Get-Item -LiteralPath $package).Length -gt 10MB) { 'Package exceeds 10 MiB' }
        )
    }
    $release = Join-Path $root 'release'
    New-Item -ItemType Directory -Path $release -Force | Out-Null
    $evidence | ConvertTo-Json -Depth 6 | Set-Content -LiteralPath (Join-Path $release 'package-evidence.json') -Encoding UTF8
    $evidence | ConvertTo-Json -Depth 6
} finally {
    $archive.Dispose()
}
