# Route-list parity (spec 072 T027): compares the routes of a dist build with a saved baseline.
#   routeParity.ps1 -Save      write the baseline from the current dist
#   routeParity.ps1            compare the current dist with the baseline (exit 1 on any difference)
# A route is an html file path under dist, relative and with forward slashes (a/b/index.html -> /a/b/).
param(
    [switch]$Save,
    [string]$Dist = (Join-Path (Split-Path $PSScriptRoot) "apps\web\dist"),
    [string]$Baseline = "C:\Dev\learnCoreSkills\subjects\mathematics\tests\fixtures\legacy-routes.txt"
)

if (-not (Test-Path $Dist)) { Write-Host "FAIL: no dist at $Dist (build the app first)"; exit 1 }

$root = (Resolve-Path $Dist).Path.TrimEnd('\')
$routes = Get-ChildItem -Path $root -Recurse -Filter *.html -File | ForEach-Object {
    $rel = $_.FullName.Substring($root.Length + 1).Replace('\', '/')
    if ($rel -eq 'index.html') { '/' }
    elseif ($rel.EndsWith('/index.html')) { '/' + $rel.Substring(0, $rel.Length - 'index.html'.Length) }
    else { '/' + $rel }
} | Sort-Object -Unique

if ($Save) {
    New-Item -ItemType Directory -Force -Path (Split-Path $Baseline) | Out-Null
    Set-Content -Path $Baseline -Value $routes -Encoding utf8
    Write-Host "Saved $($routes.Count) routes to $Baseline"
    exit 0
}

if (-not (Test-Path $Baseline)) { Write-Host "FAIL: no baseline at $Baseline (run with -Save)"; exit 1 }

$expected = Get-Content $Baseline | Where-Object { $_ -ne '' }
$missing = $expected | Where-Object { $routes -notcontains $_ }
$extra = $routes | Where-Object { $expected -notcontains $_ }
$missing | ForEach-Object { Write-Host "missing: $_" }
$extra | ForEach-Object { Write-Host "new:     $_" }
if (@($missing).Count -gt 0 -or @($extra).Count -gt 0) {
    Write-Host "FAIL: routes differ ($(@($missing).Count) missing, $(@($extra).Count) new)"
    exit 1
}
Write-Host "PASS: $($routes.Count) routes match"
