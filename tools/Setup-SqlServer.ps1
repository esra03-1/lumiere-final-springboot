param([ValidatePattern('^LumiereSalon(?:_QA)?$')][string]$Database='LumiereSalon', [switch]$EnableLocalTcp)
$ErrorActionPreference='Stop'
$projectRoot=Split-Path $PSScriptRoot -Parent
$logDir=Join-Path $projectRoot '.tools'
New-Item -ItemType Directory -Path $logDir -Force | Out-Null
$logFile=Join-Path $logDir 'sqlserver-setup.log'
try {
    $sqlcmd=(Get-Command sqlcmd -ErrorAction SilentlyContinue).Source
    if (!$sqlcmd) { $sqlcmd='C:/Program Files/Microsoft SQL Server/Client SDK/ODBC/170/Tools/Binn/SQLCMD.EXE' }
    if (!(Test-Path -LiteralPath $sqlcmd)) { throw 'SQL Server command line tools (sqlcmd) are required.' }
    $instances=Get-ItemProperty 'HKLM:/SOFTWARE/Microsoft/Microsoft SQL Server/Instance Names/SQL'
    $instance=$instances.MSSQLSERVER
    if (!$instance) { throw 'Default MSSQLSERVER instance not found. Configure SALON_DB_URL for your instance.' }
    $tcp="HKLM:/SOFTWARE/Microsoft/Microsoft SQL Server/$instance/MSSQLServer/SuperSocketNetLib/Tcp"
    if ((Get-ItemProperty $tcp).Enabled -ne 1) {
        if (!$EnableLocalTcp) { throw 'TCP is disabled. Run this script with -EnableLocalTcp as Windows administrator once.' }
        $identity=[Security.Principal.WindowsIdentity]::GetCurrent()
        if (!([Security.Principal.WindowsPrincipal]::new($identity)).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
            throw 'Windows administrator access is required to enable TCP and restart MSSQLSERVER.'
        }
        $active=& $sqlcmd -S localhost -E -C -b -l 5 -h -1 -W -Q "SET NOCOUNT ON; SELECT COUNT(*) FROM sys.dm_exec_sessions WHERE is_user_process=1 AND session_id<>@@SPID AND program_name NOT LIKE 'SQLServerCEIP%';"
        if ($LASTEXITCODE -ne 0 -or [int](($active | Out-String).Trim()) -ne 0) { throw 'Other SQL clients are connected. Close them before enabling local TCP.' }
        $backup=Join-Path $logDir ('sqlserver-tcp-before-'+(Get-Date -Format 'yyyyMMdd-HHmmss')+'.reg')
        & reg.exe export "HKLM\SOFTWARE\Microsoft\Microsoft SQL Server\$instance\MSSQLServer\SuperSocketNetLib\Tcp" $backup /y | Out-Null
        if ($LASTEXITCODE -ne 0) { throw 'Could not back up SQL TCP settings.' }
        Set-ItemProperty $tcp -Name Enabled -Value 1
        Set-ItemProperty $tcp -Name ListenOnAllIPs -Value 0
        foreach ($ip in Get-ChildItem $tcp) {
            $config=Get-ItemProperty $ip.PSPath
            if ($config.PSChildName -eq 'IPAll') { continue }
            $loopback=$config.IpAddress -in @('127.0.0.1','::1')
            Set-ItemProperty $ip.PSPath -Name Enabled -Value ([int]$loopback)
            if ($loopback) {
                Set-ItemProperty $ip.PSPath -Name TcpDynamicPorts -Value ''
                Set-ItemProperty $ip.PSPath -Name TcpPort -Value '1433'
            }
        }
        Restart-Service MSSQLSERVER -ErrorAction Stop
        (Get-Service MSSQLSERVER).WaitForStatus('Running',[TimeSpan]::FromSeconds(40))
    }
    $query="IF DB_ID(N'$Database') IS NULL BEGIN CREATE DATABASE [$Database]; END; SELECT name FROM sys.databases WHERE name=N'$Database';"
    # Shared memory provisions the database without SQL password credentials.
    # The application validates TCP with Microsoft JDBC NativeAuthentication.
    $result=& $sqlcmd -S localhost -E -C -b -l 15 -Q $query -W
    if ($LASTEXITCODE -ne 0) { throw 'SQL database creation failed.' }
    "SUCCESS $(Get-Date -Format o) Database=$Database`n$($result | Out-String)" | Set-Content -LiteralPath $logFile -Encoding UTF8
    Write-Host "SQL Server ready: $Database (localhost:1433, Windows authentication)."
} catch {
    "FAILED $(Get-Date -Format o)`n$_" | Set-Content -LiteralPath $logFile -Encoding UTF8
    Write-Error $_
    exit 1
}
