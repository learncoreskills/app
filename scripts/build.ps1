param([string]$Target = "C:\Dev\learnCoreSkills\distrib-local")
# Local preview build. The build itself is scripts/assembleSite.mjs, the same one the deploy uses.
# A bash caller can strip the backslashes of "C:\Dev\x" into "C:Devx", which would write the site under the cwd.
if ($Target -notmatch '^[A-Za-z]:[\\/]') {
    Write-Host "FAIL: -Target must be an absolute path with separators (got '$Target'). Quote it, or use forward slashes." -ForegroundColor Red
    exit 1
}
node "$PSScriptRoot\assembleSite.mjs" --out $Target
exit $LASTEXITCODE
