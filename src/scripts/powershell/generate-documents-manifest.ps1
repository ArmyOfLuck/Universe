param(
  [string]$DocumentsDir = (Join-Path -Path (Get-Location) -ChildPath "documents"),
  [string]$OutFile = (Join-Path -Path (Join-Path -Path (Get-Location) -ChildPath "documents") -ChildPath "manifest.json")
)

$ErrorActionPreference = "Stop"

if (-not (Test-Path -LiteralPath $DocumentsDir)) {
  throw "Documents folder not found: $DocumentsDir"
}

$items = Get-ChildItem -Path $DocumentsDir -File -Recurse |
  Where-Object {
    ($_.Name.ToLower().EndsWith(".pdf") -or
    $_.Name.ToLower().EndsWith(".docx") -or
    $_.Name.ToLower().EndsWith(".xlsx") -or
    $_.Name.ToLower().EndsWith(".xls") -or
    $_.Name.ToLower().EndsWith(".txt") -or
    $_.Name.ToLower().EndsWith(".md")) -and
    # Exclude Personal folder from public manifest
    ($_.FullName -notlike "*\Personal\*")
  } |
  Sort-Object -Property Name |
  ForEach-Object {
    if ($_.Name.ToLower().EndsWith(".pdf")) { $type = "pdf" }
    elseif ($_.Name.ToLower().EndsWith(".docx")) { $type = "docx" }
    elseif ($_.Name.ToLower().EndsWith(".txt")) { $type = "txt" }
    elseif ($_.Name.ToLower().EndsWith(".md")) { $type = "md" }
    else { $type = "excel" }

    # Get relative path with forward slashes
    $relativePath = $_.FullName.Replace($DocumentsDir + "\", "").Replace("\", "/")

    # Determine subject based on folder
    $subject = if ($relativePath -like "maths pdf/*") { "maths" } else { "other" }

    # Convert last write time to unix-milliseconds
    $ms = [long](($_.LastWriteTimeUtc - (Get-Date "1970-01-01T00:00:00Z")).TotalMilliseconds)
    [pscustomobject]@{
      name = $relativePath
      type = $type
      subject = $subject
      sizeBytes = [long]$_.Length
      lastModifiedMs = $ms
    }
  }

$json = $items | ConvertTo-Json -Depth 3
$json | Set-Content -Path $OutFile -Encoding UTF8

Write-Host ("Updated manifest: {0} ({1} files)" -f $OutFile, $items.Count)

# ── Personal folder manifest (separate, not public) ──
$personalDir = Join-Path -Path $DocumentsDir -ChildPath "Personal"
if (Test-Path -LiteralPath $personalDir) {
  $personalItems = Get-ChildItem -Path $personalDir -File -Recurse |
    Where-Object {
      $_.Name.ToLower().EndsWith(".pdf")  -or
      $_.Name.ToLower().EndsWith(".docx") -or
      $_.Name.ToLower().EndsWith(".xlsx") -or
      $_.Name.ToLower().EndsWith(".xls")  -or
      $_.Name.ToLower().EndsWith(".txt")  -or
      $_.Name.ToLower().EndsWith(".md")
    } |
    Sort-Object -Property Name |
    ForEach-Object {
      if ($_.Name.ToLower().EndsWith(".pdf"))        { $type = "pdf" }
      elseif ($_.Name.ToLower().EndsWith(".docx"))   { $type = "docx" }
      elseif ($_.Name.ToLower().EndsWith(".txt"))    { $type = "txt" }
      elseif ($_.Name.ToLower().EndsWith(".md"))     { $type = "md" }
      else                                           { $type = "excel" }

      $relativePath = "Personal/" + $_.Name
      $ms = [long](($_.LastWriteTimeUtc - (Get-Date "1970-01-01T00:00:00Z")).TotalMilliseconds)
      [pscustomobject]@{
        name          = $relativePath
        type          = $type
        sizeBytes     = [long]$_.Length
        lastModifiedMs = $ms
      }
    }

  $personalJson = @($personalItems) | ConvertTo-Json -Depth 3
  $personalOut  = Join-Path -Path $DocumentsDir -ChildPath "personal-manifest.json"
  $personalJson | Set-Content -Path $personalOut -Encoding UTF8
  Write-Host ("Updated personal manifest: {0} ({1} files)" -f $personalOut, @($personalItems).Count)
}

