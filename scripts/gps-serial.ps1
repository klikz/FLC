<#
.SYNOPSIS
  WanWay (Neoway modulli) GPS trackerni USB serial port orqali sozlash.

.DESCRIPTION
  Qurilma USB ga ulanganda Windows'da "Neoway Generic Serial" portlari paydo bo'ladi
  (Neoway USB drayveri o'rnatilgan bo'lishi shart). Bu skript:
    -List           : COM portlar va Neoway qurilmalarini ko'rsatadi
    -Probe          : har bir portga faqat o'qish buyrug'ini (PARAM#) yuborib, kim javob berishini topadi
    -Port + -Command: tanlangan portga buyruq yuborib, javobni chiqaradi

.EXAMPLE
  .\scripts\gps-serial.ps1 -List
  .\scripts\gps-serial.ps1 -Probe
  .\scripts\gps-serial.ps1 -Port COM7 -Command "PARAM#"
  .\scripts\gps-serial.ps1 -Port COM7 -Command "SERVER,0,203.0.113.10,5006,0#"
  .\scripts\gps-serial.ps1 -Port COM7 -Command "RESET#"
#>
param(
    [switch]$List,
    [switch]$Probe,
    [string]$Port,
    [string]$Command,
    [int]$Baud = 115200,
    [int]$WaitSec = 3,
    [string]$ProbeCommand = "PARAM#"
)

function Get-NeowayPorts {
    Get-PnpDevice -PresentOnly -ErrorAction SilentlyContinue |
        Where-Object { $_.InstanceId -like 'USB\VID_2949*' -or $_.FriendlyName -match 'Neoway' } |
        Select-Object Status, Class, FriendlyName, InstanceId
}

function Invoke-SerialCommand([string]$PortName, [string]$Text, [int]$BaudRate, [int]$Seconds) {
    $sp = New-Object System.IO.Ports.SerialPort $PortName, $BaudRate, 'None', 8, 'One'
    $sp.ReadTimeout = 500
    $sp.WriteTimeout = 2000
    $sp.DtrEnable = $true
    $sp.RtsEnable = $true
    try {
        $sp.Open()
        $sp.DiscardInBuffer()
        $sp.Write($Text + "`r`n")
        $deadline = (Get-Date).AddSeconds($Seconds)
        $sb = New-Object System.Text.StringBuilder
        while ((Get-Date) -lt $deadline) {
            Start-Sleep -Milliseconds 200
            $chunk = $sp.ReadExisting()
            if ($chunk) { [void]$sb.Append($chunk) }
        }
        return $sb.ToString()
    } finally {
        if ($sp.IsOpen) { $sp.Close() }
        $sp.Dispose()
    }
}

if ($List -or (-not $Probe -and -not $Port)) {
    Write-Host "COM portlar:" -ForegroundColor Cyan
    [System.IO.Ports.SerialPort]::GetPortNames() | Sort-Object | ForEach-Object { "  $_" }
    Write-Host "`nNeoway (GPS) qurilmalari:" -ForegroundColor Cyan
    Get-NeowayPorts | Format-Table -AutoSize | Out-String -Width 200
    $bad = Get-NeowayPorts | Where-Object { $_.Status -ne 'OK' }
    if ($bad) {
        Write-Host "Ba'zi Neoway portlari drayversiz (Status=Error). Neoway USB drayverini o'rnating," -ForegroundColor Yellow
        Write-Host "keyin qurilmani qayta ulang va -List ni yana ishga tushiring." -ForegroundColor Yellow
    }
    return
}

if ($Probe) {
    $ports = [System.IO.Ports.SerialPort]::GetPortNames() | Sort-Object
    foreach ($p in $ports) {
        Write-Host "--- $p ($ProbeCommand) ---" -ForegroundColor Cyan
        try {
            $reply = Invoke-SerialCommand $p $ProbeCommand $Baud $WaitSec
            if ($reply) { $reply } else { "(javob yo'q)" }
        } catch {
            "(ochib bo'lmadi: $($_.Exception.Message))"
        }
    }
    return
}

if (-not $Command) {
    Write-Error "-Command kerak, masalan: -Command `"PARAM#`""
    exit 1
}
$reply = Invoke-SerialCommand $Port $Command $Baud $WaitSec
if ($reply) { $reply } else { Write-Host "(javob yo'q - boshqa portni yoki -Baud 9600 ni sinab ko'ring)" -ForegroundColor Yellow }
