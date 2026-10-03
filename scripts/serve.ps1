param([int]$Port = 3000)

$DistribLocal = "C:\Dev\learnCoreSkills\distrib-local"

function Write-Status {
    param([string]$Msg, [ConsoleColor]$C = "Cyan")
    Write-Host "[$(Get-Date -Format 'HH:mm:ss')] $Msg" -ForegroundColor $C
}

if (-not (Test-Path $DistribLocal)) {
    Write-Status "Error: distrib-local not found. Run build.ps1 first." "Red"
    exit 1
}

Write-Status "Starting web server on http://localhost:$Port" "Green"

$escapedPath = $DistribLocal -replace '\\', '\\'

$serverJs = @"
import http from 'http';
import fs from 'fs';
import path from 'path';

const rootPath = '$escapedPath';
let lastSum = 0;

const getChecksum = () => {
    let sum = 0;
    try {
        const files = fs.readdirSync(rootPath, { recursive: true });
        files.forEach(f => {
            try {
                const stat = fs.statSync(path.join(rootPath, f));
                sum += stat.mtimeMs;
            } catch (e) {}
        });
    } catch (e) {}
    return sum;
};

lastSum = getChecksum();

const server = http.createServer((req, res) => {
    if (req.url === '/__livereload') {
        const sum = getChecksum();
        const changed = sum !== lastSum;
        if (changed) lastSum = sum;
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ changed }));
        return;
    }

    // Resolve like GitHub Pages: a directory serves its own index.html (so /en/parent gets the
    // prerendered /en/parent/index.html, with its own title); query/hash ignored.
    const urlPath = decodeURIComponent(req.url.split('?')[0].split('#')[0]);
    let file = path.join(rootPath, urlPath);
    try { if (fs.statSync(file).isDirectory()) file = path.join(file, 'index.html'); } catch (e) {}
    fs.readFile(file, (err, data) => {
        if (err && /\.(json|js|css|png|jpg|svg|ico|woff2?)$/.test(urlPath)) {
            res.writeHead(404, { 'Content-Type': 'text/plain' });
            res.end('Not Found');
        } else if (err) {
            fs.readFile(path.join(rootPath, '404.html'), (e2, d2) => {
                if (e2) {
                    res.writeHead(404, { 'Content-Type': 'text/plain' });
                    res.end('Not Found');
                } else {
                    const script = '<script>setInterval(()=>{fetch("/__livereload").then(r=>r.json()).then(d=>{if(d.changed)location.reload()})},500)</script>';
                    const html = d2.toString().replace('</body>', script + '</body>');
                    res.writeHead(200, { 'Content-Type': 'text/html' });
                    res.end(html);
                }
            });
        } else {
            const ext = path.extname(file);
            const types = {
                '.html': 'text/html', '.js': 'application/javascript',
                '.css': 'text/css', '.json': 'application/json',
                '.png': 'image/png', '.jpg': 'image/jpeg', '.gif': 'image/gif',
                '.svg': 'image/svg+xml', '.ico': 'image/x-icon',
                '.woff': 'font/woff', '.woff2': 'font/woff2'
            };
            if (ext === '.html') {
                const script = '<script>setInterval(()=>{fetch("/__livereload").then(r=>r.json()).then(d=>{if(d.changed)location.reload()})},500)</script>';
                res.writeHead(200, { 'Content-Type': 'text/html' });
                res.end(data.toString().replace('</body>', script + '</body>'));
                return;
            }
            res.writeHead(200, { 'Content-Type': types[ext] || 'application/octet-stream' });
            res.end(data);
        }
    });
});
server.listen($Port, '127.0.0.1', () => {
    console.log('Server running on http://127.0.0.1:$Port');
});
"@

$serverScript = "$DistribLocal\.server.js"
Set-Content -Path $serverScript -Value $serverJs

$proc = Start-Process -FilePath "node" -ArgumentList $serverScript -PassThru -NoNewWindow

Write-Status "Server running. Press Ctrl+C to stop." "Green"
Write-Status "Watching distrib-local for changes..." "Cyan"

$watcher = New-Object System.IO.FileSystemWatcher
$watcher.Path = $DistribLocal
$watcher.IncludeSubdirectories = $true
$watcher.EnableRaisingEvents = $true

Register-ObjectEvent -InputObject $watcher -EventName "Changed" -SourceIdentifier "FileChanged" -Action {
    Write-Status "✓ Files changed - browser will reload" "Green"
} | Out-Null

Register-ObjectEvent -InputObject $watcher -EventName "Created" -SourceIdentifier "FileCreated" -Action {
    Write-Status "✓ Files added - browser will reload" "Green"
} | Out-Null

try {
    while ($true) { Start-Sleep -Seconds 10 }
}
finally {
    Write-Status "Stopping..." "Yellow"
    Unregister-Event -SourceIdentifier "FileChanged" -ErrorAction SilentlyContinue
    Unregister-Event -SourceIdentifier "FileCreated" -ErrorAction SilentlyContinue
    if ($watcher) { $watcher.Dispose() }
    if ($proc -and -not $proc.HasExited) {
        $proc | Stop-Process -Force
    }
    if (Test-Path $serverScript) {
        Remove-Item $serverScript -Force
    }
    Write-Status "Done" "Green"
}
