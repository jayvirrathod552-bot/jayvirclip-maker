param(
    [Parameter(Mandatory=$true)][string]$CaptionsJson,
    [Parameter(Mandatory=$true)][string]$OutDir,
    [Parameter(Mandatory=$true)][int]$Width,
    [Parameter(Mandatory=$true)][double]$Duration
)

$ErrorActionPreference = "Stop"
Add-Type -AssemblyName PresentationCore,PresentationFramework,WindowsBase

if (-not (Test-Path $OutDir)) {
    New-Item -ItemType Directory -Path $OutDir -Force | Out-Null
}

$scale = $Width / 1080.0
$stripH = [int][Math]::Round(190 * $scale)
if ($stripH % 2 -ne 0) { $stripH += 1 }

$rawJson = Get-Content -Path $CaptionsJson -Raw -Encoding UTF8
$captions = $rawJson | ConvertFrom-Json
if (-not $captions -or $captions.Count -eq 0) {
    exit 1
}

# Create blank transparent PNG
function Save-TransparentPng([string]$FilePath, [int]$W, [int]$H) {
    $dv = New-Object System.Windows.Media.DrawingVisual
    $dc = $dv.RenderOpen()
    $dc.DrawRectangle([System.Windows.Media.Brushes]::Transparent, $null, (New-Object System.Windows.Rect(0, 0, $W, $H)))
    $dc.Close()
    $rtb = New-Object System.Windows.Media.Imaging.RenderTargetBitmap($W, $H, 96, 96, [System.Windows.Media.PixelFormats]::Pbgra32)
    $rtb.Render($dv)
    $enc = New-Object System.Windows.Media.Imaging.PngBitmapEncoder
    $enc.Frames.Add([System.Windows.Media.Imaging.BitmapFrame]::Create($rtb))
    $fs = [System.IO.File]::Open($FilePath, [System.IO.FileMode]::Create)
    $enc.Save($fs)
    $fs.Close()
}

$blankPath = Join-Path $OutDir "blank.png"
Save-TransparentPng -FilePath $blankPath -W $Width -H $stripH

# Brushes & Typeface
$typeface = New-Object System.Windows.Media.Typeface(
    (New-Object System.Windows.Media.FontFamily("Nirmala UI, Segoe UI")),
    [System.Windows.FontStyles]::Normal,
    [System.Windows.FontWeights]::Bold,
    [System.Windows.FontStretches]::Normal
)

$inactiveBg = New-Object System.Windows.Media.SolidColorBrush([System.Windows.Media.Color]::FromArgb(230, 10, 10, 15))
$inactiveBorder = New-Object System.Windows.Media.Pen((New-Object System.Windows.Media.SolidColorBrush([System.Windows.Media.Color]::FromArgb(55, 255, 255, 255))), (1.5 * $scale))
$activeBg = New-Object System.Windows.Media.SolidColorBrush([System.Windows.Media.Color]::FromArgb(255, 250, 204, 21))
$activeBorder = New-Object System.Windows.Media.Pen((New-Object System.Windows.Media.SolidColorBrush([System.Windows.Media.Color]::FromArgb(255, 253, 224, 71))), (1.5 * $scale))
$whiteBrush = [System.Windows.Media.Brushes]::White
$blackBrush = [System.Windows.Media.Brushes]::Black
$culture = [System.Globalization.CultureInfo]::InvariantCulture

function Render-CuePng([string]$FilePath, [string[]]$Words, [int]$ActiveIdx) {
    $fontSize = 46.0 * $scale
    $padX = 24.0 * $scale
    $padY = 12.0 * $scale
    $gap = 16.0 * $scale
    $radius = 16.0 * $scale
    $maxRowW = $Width - (72.0 * $scale)

    # Auto-shrink font if 3 words are wider than maxRowW
    for ($attempt = 0; $attempt -lt 6; $attempt++) {
        $totalW = 0.0
        $ftList = @()
        for ($i = 0; $i -lt $Words.Count; $i++) {
            $brush = if ($i -eq $ActiveIdx) { $blackBrush } else { $whiteBrush }
            $ft = New-Object System.Windows.Media.FormattedText(
                $Words[$i], $culture, [System.Windows.FlowDirection]::LeftToRight,
                $typeface, $fontSize, $brush, 1.0
            )
            $ftList += $ft
            $pillW = $ft.Width + (2.0 * $padX)
            $totalW += $pillW
            if ($i -gt 0) { $totalW += $gap }
        }
        if ($totalW -le $maxRowW -or $fontSize -le (26.0 * $scale)) {
            break
        }
        $fontSize *= 0.88
        $padX *= 0.90
        $gap *= 0.90
    }

    $dv = New-Object System.Windows.Media.DrawingVisual
    $dc = $dv.RenderOpen()

    $curX = ($Width - $totalW) / 2.0
    for ($i = 0; $i -lt $Words.Count; $i++) {
        $ft = $ftList[$i]
        $pillW = $ft.Width + (2.0 * $padX)
        $pillH = $ft.Height + (2.0 * $padY)
        $pillY = ($stripH - $pillH) / 2.0

        $rect = New-Object System.Windows.Rect($curX, $pillY, $pillW, $pillH)
        if ($i -eq $ActiveIdx) {
            $dc.DrawRoundedRectangle($activeBg, $activeBorder, $rect, $radius, $radius)
        } else {
            $dc.DrawRoundedRectangle($inactiveBg, $inactiveBorder, $rect, $radius, $radius)
        }

        $textPt = New-Object System.Windows.Point(($curX + $padX), ($pillY + $padY))
        $dc.DrawText($ft, $textPt)

        $curX += $pillW + $gap
    }

    $dc.Close()
    $rtb = New-Object System.Windows.Media.Imaging.RenderTargetBitmap($Width, $stripH, 96, 96, [System.Windows.Media.PixelFormats]::Pbgra32)
    $rtb.Render($dv)
    $enc = New-Object System.Windows.Media.Imaging.PngBitmapEncoder
    $enc.Frames.Add([System.Windows.Media.Imaging.BitmapFrame]::Create($rtb))
    $fs = [System.IO.File]::Open($FilePath, [System.IO.FileMode]::Create)
    $enc.Save($fs)
    $fs.Close()
}

# Build timeline of cues (3 words per chunk, highlighting active word)
$cues = New-Object System.Collections.Generic.List[object]
$chunkSize = 3
for ($c = 0; $c -lt $captions.Count; $c += $chunkSize) {
    $endIdx = [Math]::Min($c + $chunkSize - 1, $captions.Count - 1)
    $chunkItems = @()
    for ($k = $c; $k -le $endIdx; $k++) {
        $w = [string]$captions[$k].word
        if ($w -and $w.Trim().Length -gt 0) {
            $chunkItems += $captions[$k]
        }
    }
    if ($chunkItems.Count -eq 0) { continue }
    $words = @($chunkItems | ForEach-Object { ([string]$_.word).Trim() })

    for ($a = 0; $a -lt $chunkItems.Count; $a++) {
        $s = [double]$chunkItems[$a].start
        $e = [double]$chunkItems[$a].end
        if ($s -lt 0) { $s = 0.0 }
        if ($e -le $s) { $e = $s + 0.35 }
        if ($s -ge $Duration) { continue }
        if ($e -gt $Duration) { $e = $Duration }
        $cues.Add([PSCustomObject]@{ Start = $s; End = $e; Words = $words; ActiveIdx = $a })
    }
}

if ($cues.Count -eq 0) {
    exit 1
}

# Clamp overlaps and generate PNGs + ffconcat
$ffLines = New-Object System.Collections.Generic.List[string]
$ffLines.Add("ffconcat version 1.0")
$cursor = 0.0
$cueIdx = 0

for ($i = 0; $i -lt $cues.Count; $i++) {
    $cue = $cues[$i]
    $s = [Math]::Max($cursor, $cue.Start)
    $e = $cue.End
    if ($i + 1 -lt $cues.Count) {
        $nextS = $cues[$i + 1].Start
        if ($nextS -gt $s) {
            $e = [Math]::Min($e, $nextS)
        }
    }
    if ($e -le ($s + 0.04)) { continue }

    $gapDur = $s - $cursor
    if ($gapDur -gt 0.015) {
        $ffLines.Add("file 'blank.png'")
        $ffLines.Add(("duration {0:F3}" -f $gapDur).Replace(",", "."))
        $cursor = $s
    }

    $cueIdx++
    $cueFile = "cue_{0:D4}.png" -f $cueIdx
    $cuePath = Join-Path $OutDir $cueFile
    Render-CuePng -FilePath $cuePath -Words $cue.Words -ActiveIdx $cue.ActiveIdx

    $cueDur = $e - $cursor
    $ffLines.Add("file '$cueFile'")
    $ffLines.Add(("duration {0:F3}" -f $cueDur).Replace(",", "."))
    $cursor = $e
}

if ($cursor -lt $Duration) {
    $tail = $Duration - $cursor
    $ffLines.Add("file 'blank.png'")
    $ffLines.Add(("duration {0:F3}" -f $tail).Replace(",", "."))
}
$ffLines.Add("file 'blank.png'")

$concatPath = Join-Path $OutDir "subs.ffconcat"
[System.IO.File]::WriteAllLines($concatPath, $ffLines, (New-Object System.Text.UTF8Encoding($false)))
Write-Output "OK:$cueIdx"
