<#
.SYNOPSIS
  Unified fail-closed Python 3.12/3.13 resolver for JobPilot AI ops scripts (OPS-03).
.DESCRIPTION
  Resolution order (strictly explicit; NEVER silently depends on sibling repos, NEVER auto-installs,
  NEVER falls back to bare Python 3.14 or untrusted relative executables):
    1. Explicit -Python argument
    2. $env:JOBPILOT_PYTHON
    3. <RepoRoot>\.venv312\Scripts\python.exe
    4. <RepoRoot>\.venv\Scripts\python.exe
    5. $env:JOBPILOT_SHARED_PYTHON (only when explicitly configured by the user)
    6. Windows launcher `py -3.12` (resolved to its canonical executable path)

  Verifies:
    - Canonical existing executable path
    - Python version is >= 3.12 and < 3.14 (rejects Python 3.14 & < 3.12)
    - Required packages (fastapi, pydantic, uvicorn; plus httpx when -RequireTestDeps is set)
#>
Set-StrictMode -Version Latest

function Resolve-JobPilotPython {
  [CmdletBinding()]
  param(
    [Parameter(Mandatory = $true)]
    [string]$RepoRoot,
    [string]$Python = '',
    [switch]$RequireTestDeps
  )

  $resolvedRoot = (Resolve-Path -LiteralPath $RepoRoot).Path
  $candidates = New-Object System.Collections.Generic.List[hashtable]

  if (-not [string]::IsNullOrWhiteSpace($Python)) {
    # Explicit -Python is strict (fail-closed): never silently fall back to another interpreter.
    $candidates.Add(@{ Source = '-Python'; Path = $Python })
  } else {
    if (-not [string]::IsNullOrWhiteSpace($env:JOBPILOT_PYTHON)) {
      $candidates.Add(@{ Source = 'env:JOBPILOT_PYTHON'; Path = $env:JOBPILOT_PYTHON })
    }
    $candidates.Add(@{ Source = 'repo:.venv312'; Path = (Join-Path $resolvedRoot '.venv312\Scripts\python.exe') })
    $candidates.Add(@{ Source = 'repo:.venv'; Path = (Join-Path $resolvedRoot '.venv\Scripts\python.exe') })
    if (-not [string]::IsNullOrWhiteSpace($env:JOBPILOT_SHARED_PYTHON)) {
      $candidates.Add(@{ Source = 'env:JOBPILOT_SHARED_PYTHON'; Path = $env:JOBPILOT_SHARED_PYTHON })
    }

    # Optional py -3.12 launcher resolution (canonical path only, never bare `python`).
    $pyLauncher = Get-Command 'py.exe' -CommandType Application -ErrorAction SilentlyContinue
    if ($null -ne $pyLauncher) {
      try {
        $py312Path = (& $pyLauncher.Source -3.12 -c "import sys; print(sys.executable)" 2>$null | Select-Object -First 1)
        if ($LASTEXITCODE -eq 0 -and -not [string]::IsNullOrWhiteSpace($py312Path)) {
          $candidates.Add(@{ Source = 'py -3.12'; Path = $py312Path.Trim() })
        }
      } catch {
        # Ignore missing py -3.12; continue fail-closed check below.
      }
    }
  }

  $errors = New-Object System.Collections.Generic.List[string]
  $modules = if ($RequireTestDeps) { 'fastapi, pydantic, uvicorn, httpx' } else { 'fastapi, pydantic, uvicorn' }
  $probeCode = "import sys; assert (3,12) <= sys.version_info[:2] < (3,14), f'unsupported:{sys.version_info.major}.{sys.version_info.minor}'; import $modules; print(f'{sys.version_info.major}.{sys.version_info.minor}.{sys.version_info.micro}')"

  $seen = New-Object System.Collections.Generic.HashSet[string]([System.StringComparer]::OrdinalIgnoreCase)

  foreach ($item in $candidates) {
    $rawPath = $item.Path
    $source = $item.Source
    if ([string]::IsNullOrWhiteSpace($rawPath)) { continue }

    # Reject bare command names (untrusted PATH resolution); require explicit rooted/existing file path.
    if (-not [System.IO.Path]::IsPathRooted($rawPath)) {
      $errors.Add("[$source] 拒绝非绝对路径解释器：$rawPath")
      continue
    }
    if (-not (Test-Path -LiteralPath $rawPath -PathType Leaf)) {
      if ($source -in @('-Python', 'env:JOBPILOT_PYTHON', 'env:JOBPILOT_SHARED_PYTHON')) {
        $errors.Add("[$source] 指定的 Python 不存在：$rawPath")
      }
      continue
    }
    $fullPath = (Resolve-Path -LiteralPath $rawPath).Path
    if (-not $seen.Add($fullPath)) { continue }

    $psi = [System.Diagnostics.ProcessStartInfo]::new()
    $psi.FileName = $fullPath
    $psi.Arguments = "-B -X utf8 -c `"$probeCode`""
    $psi.WorkingDirectory = $resolvedRoot
    $psi.UseShellExecute = $false
    $psi.RedirectStandardOutput = $true
    $psi.RedirectStandardError = $true
    $psi.StandardOutputEncoding = [System.Text.Encoding]::UTF8
    $psi.StandardErrorEncoding = [System.Text.Encoding]::UTF8
    try {
      $proc = [System.Diagnostics.Process]::Start($psi)
      $out = $proc.StandardOutput.ReadToEnd().Trim()
      $err = $proc.StandardError.ReadToEnd().Trim()
      $proc.WaitForExit()
      if ($proc.ExitCode -eq 0 -and -not [string]::IsNullOrWhiteSpace($out)) {
        return [PSCustomObject]@{
          Executable = $fullPath
          Source     = $source
          Version    = $out
        }
      }
      $detail = if ($err) { ($err -split "`r?`n")[-1] } else { "exit=$($proc.ExitCode)" }
      $errors.Add("[$source] $fullPath 预检未通过：$detail")
    } catch {
      $errors.Add("[$source] $fullPath 启动失败：$($_.Exception.Message)")
    }
  }

  $reasonText = if ($errors.Count -gt 0) { ($errors -join '; ') } else { '未在仓内 .venv312/.venv、JOBPILOT_PYTHON 或 py -3.12 找到可用环境' }
  throw "【Python 环境预检失败（fail-closed）】需要 Python 3.12/3.13 且已安装 $modules（不回退裸 Python 3.14，不自动安装依赖）。详情：$reasonText。请先创建仓内 .venv312 或设置 JOBPILOT_PYTHON 指向已安装 requirements-stage05a.txt 的 Python 3.12。"
}
