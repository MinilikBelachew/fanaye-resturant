param(
    [string]$Port = "COM9",
    [string]$Base64File
)

if (-not $Base64File -or -not (Test-Path $Base64File)) {
    Write-Error "Base64 file not provided or does not exist."
    exit 1
}

$b64 = Get-Content -Path $Base64File -Raw -Encoding ASCII
$bytes = [Convert]::FromBase64String($b64.Trim())

$candidatePorts = @($Port)
if ($Port -eq "COM9") { $candidatePorts += "COM8" }
elseif ($Port -eq "COM8") { $candidatePorts += "COM9" }

$sp = $null
$connected = $false
$lastError = ""

foreach ($p in $candidatePorts) {
    try {
        $sp = New-Object System.IO.Ports.SerialPort $p, 9600, "None", 8, "One"
        $sp.ReadTimeout = 3000
        $sp.WriteTimeout = 3000
        $sp.Open()
        $connected = $true
        $Port = $p
        break
    } catch {
        $lastError = $_.Exception.Message
        if ($sp -and $sp.IsOpen) { $sp.Close() }
    }
}

if (-not $connected) {
    Write-Error "Failed to connect to printer on candidate ports ($($candidatePorts -join ', ')): $lastError"
    exit 1
}

try {
    $sp.Write($bytes, 0, $bytes.Length)
    Write-Output "OK printed $($bytes.Length) bytes on $Port"
} finally {
    if ($sp -and $sp.IsOpen) { $sp.Close() }
}
