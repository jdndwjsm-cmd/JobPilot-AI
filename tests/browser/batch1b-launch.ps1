param([int]$Port=8900,[string]$Python='')
$ErrorActionPreference='Stop'
$root=(Resolve-Path (Join-Path $PSScriptRoot '../..')).Path
. (Join-Path $root 'ops/resolve_python.ps1')
$py=Resolve-JobPilotPython -RepoRoot $root -Python $Python
$listener=[Net.Sockets.TcpListener]::new([Net.IPAddress]::Loopback,$Port)
try { $listener.Start() } finally { $listener.Stop() }

$runtime=(New-Item -Path (Join-Path $root 'runtime') -ItemType Directory -Force).FullName
$environment=@{
    JOBPILOT_MODE='local-mock'
    JOBPILOT_LIVE_ENABLED='0'
    JOBPILOT_DB_NAME="r26_b1b_${Port}.sqlite3"
    JOBPILOT_SESSION_COOKIE="jobpilot_b1b_${Port}"
    JOBPILOT_MODEL_API_KEY=$null
    OPENAI_API_KEY=$null
    DASHSCOPE_API_KEY=$null
    DEEPSEEK_API_KEY=$null
}
$previous=@{}
try {
    foreach($item in $environment.GetEnumerator()){
        $previous[$item.Key]=[Environment]::GetEnvironmentVariable($item.Key,'Process')
        [Environment]::SetEnvironmentVariable($item.Key,$item.Value,'Process')
    }
    $proc=Start-Process -FilePath $py.Executable -ArgumentList '-B','-X','utf8','-m','app','--port',"$Port" `
        -WorkingDirectory $root -PassThru -WindowStyle Hidden `
        -RedirectStandardOutput "$runtime/b1b-${Port}.stdout.log" -RedirectStandardError "$runtime/b1b-${Port}.stderr.log"
} finally {
    foreach($item in $previous.GetEnumerator()){
        [Environment]::SetEnvironmentVariable($item.Key,$item.Value,'Process')
    }
}
$origin="http://127.0.0.1:$Port"
for($i=0;$i -lt 36 -and -not $proc.HasExited;$i++){
    try {
        $health=Invoke-RestMethod "$origin/health" -TimeoutSec 1
        if($health.mode -eq 'local-mock' -and $health.worker_ready){
            [pscustomobject]@{origin="$origin/";health=$health;launcher_pid=$proc.Id}|ConvertTo-Json -Depth 4
            exit 0
        }
    } catch { }
    Start-Sleep -Milliseconds 200
}
throw "Preview failed on port $Port. Review runtime/b1b-${Port}.stderr.log."
