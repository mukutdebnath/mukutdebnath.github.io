<#
.SYNOPSIS
    Optimizes and resizes raw camera photos for the "Our Story" Scrapbook.
.DESCRIPTION
    Scans us-story/raw-photos/<date>/, resizes images to max 1400px longest edge,
    compresses to web-friendly high-quality JPEG/WebP, and outputs into us-story/images/<date>/.
    Also outputs ready-to-use template snippets for data.js.
#>

param (
    [int]$MaxDimension = 1400,
    [int]$Quality = 82
)

Add-Type -AssemblyName System.Drawing

$scriptRoot = $PSScriptRoot
$rawBase = Join-Path $scriptRoot "raw-photos"
$outputBase = Join-Path $scriptRoot "images"

if (-not (Test-Path -LiteralPath $rawBase)) {
    Write-Host "[!] Raw photos directory not found: $rawBase" -ForegroundColor Red
    exit 1
}

function Get-JpegCodec() {
    $codecs = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders()
    foreach ($codec in $codecs) {
        if ($codec.MimeType -eq "image/jpeg") {
            return $codec
        }
    }
    return $null
}

$jpegCodec = Get-JpegCodec
$encoderParams = New-Object System.Drawing.Imaging.EncoderParameters(1)
$encoderParams.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter(
    [System.Drawing.Imaging.Encoder]::Quality,
    [long]$Quality
)

$dateFolders = Get-ChildItem -LiteralPath $rawBase -Directory | Sort-Object Name

if ($dateFolders.Count -eq 0) {
    Write-Host "[i] No date subfolders found in $rawBase." -ForegroundColor Yellow
    exit 0
}

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "  OUR STORY PHOTO PROCESSOR (Target: max ${MaxDimension}px, ${Quality}% Q)" -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

$processedCount = 0
$manifest = @{}

foreach ($folder in $dateFolders) {
    $dateName = $folder.Name
    $targetDir = Join-Path $outputBase $dateName
    if (-not (Test-Path -LiteralPath $targetDir)) {
        New-Item -ItemType Directory -Force -Path $targetDir | Out-Null
    }

    $extensions = @("*.jpg", "*.jpeg", "*.png", "*.bmp", "*.webp")
    $images = Get-ChildItem -LiteralPath $folder.FullName -File | Where-Object {
        $ext = $_.Extension.ToLower()
        $ext -in @(".jpg", ".jpeg", ".png", ".bmp", ".webp")
    } | Sort-Object Name

    if ($images.Count -eq 0) {
        Write-Host "[-] ${dateName}: No images found (waiting for photos)." -ForegroundColor DarkGray
        continue
    }

    Write-Host "`n[+] Processing: ${dateName} ($($images.Count) image(s))" -ForegroundColor Green
    $manifest[$dateName] = @()

    foreach ($imgFile in $images) {
        if ($imgFile.Extension.ToLower() -eq ".webp") {
            $destName = $imgFile.Name
            $destPath = Join-Path $targetDir $destName
            Copy-Item -LiteralPath $imgFile.FullName -Destination $destPath -Force
            $srcSizeKb = [Math]::Round($imgFile.Length / 1KB, 1)
            Write-Host "    ✓ $($imgFile.Name) ($srcSizeKb KB) -> copied directly (already WebP)" -ForegroundColor Cyan
            $processedCount++
            $manifest[$dateName] += "images/$dateName/$destName"
            continue
        }

        $destName = [System.IO.Path]::GetFileNameWithoutExtension($imgFile.Name) + ".jpg"
        $destPath = Join-Path $targetDir $destName

        try {
            # Load original
            $bytes = [System.IO.File]::ReadAllBytes($imgFile.FullName)
            $ms = New-Object System.IO.MemoryStream($bytes, 0, $bytes.Length)
            $srcImage = [System.Drawing.Image]::FromStream($ms)

            # Check EXIF orientation if available
            $orientationId = 0x0112
            if ($srcImage.PropertyIdList -contains $orientationId) {
                $prop = $srcImage.GetPropertyItem($orientationId)
                $val = [System.BitConverter]::ToUInt16($prop.Value, 0)
                switch ($val) {
                    2 { $srcImage.RotateFlip([System.Drawing.RotateFlipType]::RotateNoneFlipX) }
                    3 { $srcImage.RotateFlip([System.Drawing.RotateFlipType]::Rotate180FlipNone) }
                    4 { $srcImage.RotateFlip([System.Drawing.RotateFlipType]::Rotate180FlipX) }
                    5 { $srcImage.RotateFlip([System.Drawing.RotateFlipType]::Rotate90FlipX) }
                    6 { $srcImage.RotateFlip([System.Drawing.RotateFlipType]::Rotate90FlipNone) }
                    7 { $srcImage.RotateFlip([System.Drawing.RotateFlipType]::Rotate270FlipX) }
                    8 { $srcImage.RotateFlip([System.Drawing.RotateFlipType]::Rotate270FlipNone) }
                }
            }

            $origW = $srcImage.Width
            $origH = $srcImage.Height

            # Calculate proportional dimensions
            $ratio = 1.0
            if ($origW -gt $MaxDimension -or $origH -gt $MaxDimension) {
                if ($origW -ge $origH) {
                    $ratio = $MaxDimension / $origW
                } else {
                    $ratio = $MaxDimension / $origH
                }
            }

            $newW = [Math]::Max(1, [int][Math]::Round($origW * $ratio))
            $newH = [Math]::Max(1, [int][Math]::Round($origH * $ratio))

            # Render resized image with high-quality bicubic interpolation
            $destBitmap = New-Object System.Drawing.Bitmap($newW, $newH, [System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
            $graphics = [System.Drawing.Graphics]::FromImage($destBitmap)
            $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
            $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
            $graphics.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
            $graphics.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality

            $graphics.DrawImage($srcImage, 0, 0, $newW, $newH)

            # Save optimized JPEG
            $destBitmap.Save($destPath, $jpegCodec, $encoderParams)

            # Cleanup handles
            $graphics.Dispose()
            $destBitmap.Dispose()
            $srcImage.Dispose()
            $ms.Dispose()

            $srcSizeKb = [Math]::Round($imgFile.Length / 1KB, 1)
            $dstSizeKb = [Math]::Round((Get-Item -LiteralPath $destPath).Length / 1KB, 1)

            Write-Host "    ✓ $($imgFile.Name) ($srcSizeKb KB) -> $destName (${newW}x${newH}, $dstSizeKb KB)" -ForegroundColor Cyan
            $processedCount++
            $manifest[$dateName] += "images/$dateName/$destName"
        }
        catch {
            Write-Host "    ✗ Error processing $($imgFile.Name): $_" -ForegroundColor Red
        }
    }
}

Write-Host "`n==========================================================" -ForegroundColor Green
Write-Host "  Done! Processed $processedCount image(s) successfully." -ForegroundColor Green
Write-Host "  Optimized web assets are stored in: us-story/images/<date>/" -ForegroundColor Green
Write-Host "==========================================================" -ForegroundColor Green
