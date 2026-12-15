param([string]$Target = "C:\Dev\learnCoreSkills\distrib-local")
# A bash caller can strip the backslashes of "C:\Dev\x" into "C:Devx", which would write the site under the cwd.
if ($Target -notmatch '^[A-Za-z]:[\\/]') {
    Write-Host "FAIL: -Target must be an absolute path with separators (got '$Target'). Quote it, or use forward slashes." -ForegroundColor Red
    exit 1
}
$AppRoot = Split-Path $PSScriptRoot
$MathRoot = "C:\Dev\learnCoreSkills\subjects\mathematics"
# Where the whole site is written: distrib-local for local preview (default), or distrib for a deploy.
$DistribLocal = $Target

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
# Local build: skip the zero-article guard, which reads the live site's blog index (058-adsense-compliance).
if (-not $env:PRERENDER_ALLOW_NO_ARTICLES) { $env:PRERENDER_ALLOW_NO_ARTICLES = "1" }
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

# Keep the git metadata and the custom-domain CNAME when the target is the live distrib repo.
Get-ChildItem -Path $DistribLocal -Force -ErrorAction SilentlyContinue | Where-Object { $_.Name -notin '.git', 'CNAME' } | Remove-Item -Recurse -Force -ErrorAction SilentlyContinue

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

# blog and specs/docs are separate repos that deploy to learncoreskills/distrib's blog/ and docs/
# via their own CI (029-independent-deployment); the app fetches /blog/index.json and
# /docs/index.json at runtime. Replicate those two deploy steps locally, or the Blog page (and the
# narrative docs) come up empty. Both index builders are dependency-free, so no npm install.
$contentRepos = @(
    @{ Name = "blog";  Root = "C:\Dev\learnCoreSkills\blog";  Script = "scripts/buildIndex.ts";     Target = "blog" },
    @{ Name = "docs";  Root = "C:\Dev\learnCoreSkills\specs"; Script = "scripts/buildDocsIndex.ts"; Target = "docs" }
)
foreach ($repo in $contentRepos) {
    Write-Status "Building $($repo.Name) index..." "Yellow"
    Push-Location $repo.Root
    node --experimental-strip-types $repo.Script
    $ok = ($LASTEXITCODE -eq 0)
    Pop-Location
    if (-not $ok) {
        Write-Status "$($repo.Name) index build failed!" "Red"
        exit 1
    }
    $target = Join-Path $DistribLocal $repo.Target
    New-Item -ItemType Directory -Path $target -Force | Out-Null
    Copy-Item -Path (Join-Path $repo.Root "dist\*") -Destination $target -Recurse -Force
    Write-Status "Copied $($repo.Name) content to distrib-local/$($repo.Target)" "Green"
}

Write-Status "Done! Files copied to distrib-local" "Green"
