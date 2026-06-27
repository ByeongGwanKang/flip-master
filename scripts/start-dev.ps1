$ProjectRoot = Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..')
Set-Location -LiteralPath $ProjectRoot
npx vite --host 0.0.0.0 --port 5173
