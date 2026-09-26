$AppRoot = Split-Path $PSScriptRoot
$MathRoot = "C:\Dev\learnCoreSkills\subjects\mathematics"
$DistribLocal = "C:\Dev\learnCoreSkills\distrib-local"

function Write-Status {
    param([string]$Msg, [ConsoleColor]$C = "Cyan")
    Write-Host "[$(Get-Date -Format 'HH:mm:ss')] $Msg" -ForegroundColor $C
}

Write-Status "Building mathematics module..." "Yellow"
Push-Location $MathRoot
npm install
if ($LASTEXITCODE -ne 0) {
    Write-Status "Math npm install failed!" "Red"
    Pop-Location
    exit 1
}

npm run build
if ($LASTEXITCODE -ne 0) {
    Write-Status "Math build failed!" "Red"
    Pop-Location
    exit 1
}

Write-Status "Building subjects index..." "Yellow"
node --experimental-strip-types scripts/build-subjects-index.ts
if ($LASTEXITCODE -ne 0) {
    Write-Status "Math subjects-index build failed!" "Red"
    Pop-Location
    exit 1
}

Write-Status "Packaging mathematics module..." "Cyan"
npm pack
if ($LASTEXITCODE -ne 0) {
    Write-Status "Math pack failed!" "Red"
    Pop-Location
    exit 1
}

$mathTgz = Get-ChildItem -Path $MathRoot -Filter "learncoreskills-subject-math-*.tgz" -ErrorAction SilentlyContinue | Sort-Object -Property LastWriteTime -Descending | Select-Object -First 1
if ($mathTgz) {
    $vendorPath = "$AppRoot\apps\web\vendor"
    if (-not (Test-Path $vendorPath)) {
        New-Item -ItemType Directory -Path $vendorPath -Force | Out-Null
    }
    Copy-Item -Path $mathTgz.FullName -Destination "$vendorPath\learncoreskills-subject-math-0.1.0.tgz" -Force
    Write-Status "Copied math package to vendor" "Green"
}
Pop-Location

Write-Status "Installing app dependencies (monorepo root)..." "Yellow"
Push-Location $AppRoot
npm install
if ($LASTEXITCODE -ne 0) {
    Write-Status "App npm install failed!" "Red"
    Pop-Location
    exit 1
}
Pop-Location

Write-Status "Building app..." "Yellow"
Push-Location "$AppRoot\apps\web"
npm run build
if ($LASTEXITCODE -ne 0) {
    Write-Status "Build failed!" "Red"
    exit 1
}
Write-Status "Build successful" "Green"
Pop-Location

Write-Status "Copying to distrib-local..." "Cyan"
if (-not (Test-Path $DistribLocal)) {
    New-Item -ItemType Directory -Path $DistribLocal -Force | Out-Null
}

Get-ChildItem -Path $DistribLocal -Force -ErrorAction SilentlyContinue | Remove-Item -Recurse -Force -ErrorAction SilentlyContinue

$out = Join-Path $AppRoot "apps\web\dist"
if (Test-Path $out) {
    Copy-Item -Path "$out\*" -Destination $DistribLocal -Recurse -Force
} else {
    Write-Status "Build folder not found: $out" "Red"
    exit 1
}

# In production, subject-math deploys straight to learncoreskills/distrib's subjects/mathematics/
# via its own independent CI pipeline (029-independent-deployment) — apps/web's own build/deploy
# never copies it there. distrib-local needs to replicate that second deploy step locally, or the
# runtime subjectLoader's fetch of /subjects/mathematics/manifest.json (and subject-math.js) 404s
# and the mathematics module never loads.
$mathDist = Join-Path $MathRoot "dist"
if (Test-Path $mathDist) {
    $mathDistribTarget = Join-Path $DistribLocal "subjects\mathematics"
    New-Item -ItemType Directory -Path $mathDistribTarget -Force | Out-Null
    Copy-Item -Path "$mathDist\*" -Destination $mathDistribTarget -Recurse -Force
    Write-Status "Copied mathematics module to distrib-local/subjects/mathematics" "Green"
} else {
    Write-Status "Mathematics dist not found: $mathDist" "Red"
    exit 1
}

# subjects/index.json (SubjectsIndex) is a top-level path, a SIBLING of subjects/mathematics/ —
# fetchSubjectsIndex() (apps/web/src/domain/session/subjectsIndex.ts) reads it on shell startup to
# know which subjects exist at all; without it the shell sees zero subjects (a valid empty state,
# not an error), so the mathematics module silently never appears even though its own manifest/
# bundle are present under subjects/mathematics/. In production each subject's own CI merges its
# entry into the currently-published index (build-subjects-index.ts); a local build always starts
# fresh (mathematics is the only subject that exists here today).
$mathSubjectsIndex = Join-Path $MathRoot "dist-subjects-index\index.json"
if (Test-Path $mathSubjectsIndex) {
    Copy-Item -Path $mathSubjectsIndex -Destination (Join-Path $DistribLocal "subjects\index.json") -Force
    Write-Status "Copied subjects/index.json to distrib-local" "Green"
} else {
    Write-Status "subjects index not found: $mathSubjectsIndex" "Red"
    exit 1
}

Write-Status "Done! Files copied to distrib-local" "Green"
