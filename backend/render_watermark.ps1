param(
    [Parameter(Mandatory=$true)][string]$OutPng,
    [Parameter(Mandatory=$true)][int]$Width,
    [string]$Text = "@Beast Blast"
)

$ErrorActionPreference = "Stop"
Add-Type -AssemblyName PresentationCore,PresentationFramework,WindowsBase

$scale = $Width / 1080.0
$stripH = [int][Math]::Round(130 * $scale)
if ($stripH % 2 -ne 0) { $stripH += 1 }

$typeface = New-Object System.Windows.Media.Typeface(
    (New-Object System.Windows.Media.FontFamily("Segoe UI")),
    [System.Windows.FontStyles]::Normal,
    [System.Windows.FontWeights]::ExtraBold,
    [System.Windows.FontStretches]::Normal
)
$culture = [System.Globalization.CultureInfo]::InvariantCulture
$fontSize = 42.0 * $scale
$whiteBrush = New-Object System.Windows.Media.SolidColorBrush([System.Windows.Media.Color]::FromArgb(245, 255, 255, 255))
$ft = New-Object System.Windows.Media.FormattedText($Text, $culture, [System.Windows.FlowDirection]::LeftToRight, $typeface, $fontSize, $whiteBrush, 1.0)

$padX = 34.0 * $scale
$padY = 14.0 * $scale
$pillW = $ft.Width + 2.0 * $padX
$pillH = $ft.Height + 2.0 * $padY
$pillX = ($Width - $pillW) / 2.0
$pillY = ($stripH - $pillH) / 2.0

$pillBg = New-Object System.Windows.Media.SolidColorBrush([System.Windows.Media.Color]::FromArgb(170, 10, 10, 18))
$pillBorder = New-Object System.Windows.Media.Pen((New-Object System.Windows.Media.SolidColorBrush([System.Windows.Media.Color]::FromArgb(170, 250, 204, 21))), (2.5 * $scale))
$radius = $pillH / 2.0

$dv = New-Object System.Windows.Media.DrawingVisual
$dc = $dv.RenderOpen()
$dc.DrawRoundedRectangle($pillBg, $pillBorder, (New-Object System.Windows.Rect($pillX, $pillY, $pillW, $pillH)), $radius, $radius)
$dc.DrawText($ft, (New-Object System.Windows.Point(($pillX + $padX), ($pillY + $padY))))
$dc.Close()

$rtb = New-Object System.Windows.Media.Imaging.RenderTargetBitmap($Width, $stripH, 96, 96, [System.Windows.Media.PixelFormats]::Pbgra32)
$rtb.Render($dv)
$enc = New-Object System.Windows.Media.Imaging.PngBitmapEncoder
$enc.Frames.Add([System.Windows.Media.Imaging.BitmapFrame]::Create($rtb))
$fs = [System.IO.File]::Open($OutPng, [System.IO.FileMode]::Create)
$enc.Save($fs)
$fs.Close()
Write-Output "WM_OK"
