# Scripts

Run from the repo root in Windows PowerShell 5.1.

| Script | Purpose | Example |
|---|---|---|
| `bump-cachebust.ps1` | Bump every `?v=N` in `printpricer/js/*.js`, `index.html` and `CLAUDE.md` at once; refuses mixed versions | `powershell -File .\tools\bump-cachebust.ps1 -WhatIf` |
