#Requires -Version 5.1
# Replaces leftover Firefox and Kit artwork with the SkyFox logo.
[CmdletBinding()]
param(
    [string] $Root
)

$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
Add-Type -AssemblyName System.Drawing

if ([string]::IsNullOrWhiteSpace($Root)) {
    $here = if ($PSScriptRoot) { $PSScriptRoot } else { Split-Path -Parent $MyInvocation.MyCommand.Path }
    $Root = [IO.Path]::GetFullPath((Join-Path $here '..'))
}

$logoPath = Join-Path $Root 'browser\branding\skyfox\content\about-logo.png'
if (-not (Test-Path -LiteralPath $logoPath)) {
    $logoPath = Join-Path $Root 'Assets\SkyFox.png'
}
if (-not (Test-Path -LiteralPath $logoPath)) {
    throw "SkyFox artwork not found."
}

$marker = 'iVBORw0KGgoAAAANSUhEUgAAAQAAAAEACAYAAABccqhm'
$logoBytes = [IO.File]::ReadAllBytes($logoPath)
$logoB64 = [Convert]::ToBase64String($logoBytes)
$logoImage = [Drawing.Image]::FromFile($logoPath)

$skipName = @(
    'firefox-view.svg',
    'firefox-wallpaper-desktop-hills-light-rgb.svg',
    'more-from-mozilla-qr-code-simple.svg',
    'addons-mozilla.png',
    'addons-mozilla@2x.png',
    'arrow-clockwise-16.svg',
    'arrow-counterclockwise-16.svg'
)

function Test-LeftoverName([string] $name) {
    $lower = $name.ToLowerInvariant()
    if ($skipName -contains $lower) { return $false }
    if ($lower -match 'skyfox') { return $false }
    if ($lower -match 'webkit') { return $false }
    if ($lower -match 'twemoji') { return $false }
    if ($lower -match 'airmozilla') { return $false }
    if ($lower -match 'qr-code|qrcode') { return $false }
    return $lower -match 'firefox|fox|kit-|kit\.|mascot|mr-kit|br-kit|org\.mozilla\.firefox|splash-logo|pbm-logo|^lockwise\.svg$|^monitor\.svg$|^vpn-promo-logo\.svg$|^send\.svg$|mozilla-vpn|cfr-mozilla-vpn|^mozilla-logo\.|^mozilla-16\.svg$|focus-logo|vpn-logo|^vpn\.svg$|moz-vpn|pocket-swoosh|private-promo-asset|vpn-settings-get-started|relay|callout-tab-pickup|person-typing|mr-rtamo-background-image|desktop-to-mobile-banner|fenix'
}

function Test-LeftoverSvg([string] $text) {
    return $text -match '#E31587|#e31587'
}

function Get-SvgBox([string] $text) {
    $w = 256
    $h = 256
    $vb = '0 0 256 256'
    $root = $text
    if ($text -match '(?s)<svg\b[^>]*>') { $root = $Matches[0] }
    if ($root -match 'viewBox="([^"]+)"') { $vb = $Matches[1] }
    if ($root -match '\bwidth="([0-9.]+)(px)?"') { $w = [int][Math]::Max(1, [double]$Matches[1]) }
    if ($root -match '\bheight="([0-9.]+)(px)?"') { $h = [int][Math]::Max(1, [double]$Matches[1]) }
    if ($vb -match '^\s*[-\d.]+\s+[-\d.]+\s+([-\d.]+)\s+([-\d.]+)') {
        if ($w -eq 256) { $w = [int][Math]::Max(1, [double]$Matches[1]) }
        if ($h -eq 256) { $h = [int][Math]::Max(1, [double]$Matches[2]) }
    }
    return @{ W = $w; H = $h; Vb = $vb }
}

function Write-SkyFoxSvg([string] $path, [string] $original) {
    $box = Get-SvgBox $original
    $svg = @"
<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at http://mozilla.org/MPL/2.0/. -->
<svg xmlns="http://www.w3.org/2000/svg" width="$($box.W)" height="$($box.H)" viewBox="$($box.Vb)">
  <image href="data:image/png;base64,$logoB64" width="100%" height="100%" preserveAspectRatio="xMidYMid meet"/>
</svg>
"@
    [IO.File]::WriteAllText($path, $svg)
}

function Write-ResizedPng([string] $path, [int] $width, [int] $height) {
    $bmp = New-Object Drawing.Bitmap $width, $height
    $g = [Drawing.Graphics]::FromImage($bmp)
    $g.Clear([Drawing.Color]::Transparent)
    $g.InterpolationMode = [Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.DrawImage($logoImage, 0, 0, $width, $height)
    $g.Dispose()
    $bmp.Save($path, [Drawing.Imaging.ImageFormat]::Png)
    $bmp.Dispose()
}

function Write-ResizedGif([string] $path, [int] $width, [int] $height) {
    $bmp = New-Object Drawing.Bitmap $width, $height
    $g = [Drawing.Graphics]::FromImage($bmp)
    $g.Clear([Drawing.Color]::Transparent)
    $g.InterpolationMode = [Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.DrawImage($logoImage, 0, 0, $width, $height)
    $g.Dispose()
    $bmp.Save($path, [Drawing.Imaging.ImageFormat]::Gif)
    $bmp.Dispose()
}

function Write-ResizedWebp([string] $path, [int] $width, [int] $height) {
    $tmp = [IO.Path]::ChangeExtension([IO.Path]::GetTempFileName(), '.png')
    Write-ResizedPng $tmp $width $height
    $ffmpeg = Get-Command ffmpeg -ErrorAction SilentlyContinue
    if (-not $ffmpeg) {
        Remove-Item -LiteralPath $tmp -Force
        throw "ffmpeg is required to replace $path"
    }
    & $ffmpeg.Source -y -hide_banner -loglevel error -i $tmp -c:v libwebp $path | Out-Null
    if ($LASTEXITCODE -ne 0) {
        Remove-Item -LiteralPath $tmp -Force
        throw "Could not write WEBP $path"
    }
    Remove-Item -LiteralPath $tmp -Force
}

function Write-ResizedAvif([string] $path, [int] $width, [int] $height) {
    $tmp = [IO.Path]::ChangeExtension([IO.Path]::GetTempFileName(), '.png')
    Write-ResizedPng $tmp $width $height
    $ffmpeg = Get-Command ffmpeg -ErrorAction SilentlyContinue
    if (-not $ffmpeg) {
        Remove-Item -LiteralPath $tmp -Force
        throw "ffmpeg is required to replace $path"
    }
    & $ffmpeg.Source -y -hide_banner -loglevel error -i $tmp -c:v libaom-av1 -still-picture 1 -f avif $path | Out-Null
    if ($LASTEXITCODE -ne 0) {
        Remove-Item -LiteralPath $tmp -Force
        throw "Could not write AVIF $path"
    }
    Remove-Item -LiteralPath $tmp -Force
}

function Get-RasterSize([string] $path) {
    try {
        $img = [Drawing.Image]::FromFile($path)
        $size = @{ W = [Math]::Max(1, $img.Width); H = [Math]::Max(1, $img.Height) }
        $img.Dispose()
        return $size
    }
    catch {
        return @{ W = 256; H = 256 }
    }
}

$roots = @(
    (Join-Path $Root 'browser'),
    (Join-Path $Root 'toolkit'),
    (Join-Path $Root 'devtools\client'),
    (Join-Path $Root 'other-licenses')
)
$exts = @('.svg', '.png', '.gif', '.avif', '.webp', '.jpg', '.jpeg', '.ico')
$replaced = New-Object System.Collections.Generic.List[string]

foreach ($scanRoot in $roots) {
    if (-not (Test-Path -LiteralPath $scanRoot)) { continue }
    Get-ChildItem -LiteralPath $scanRoot -Recurse -File | Where-Object {
        if (-not ($exts -contains $_.Extension.ToLowerInvariant())) { return $false }
        if (Test-LeftoverName $_.Name) { return $true }
        if ($_.Extension -ne '.svg') { return $false }
        if ($skipName -contains $_.Name.ToLowerInvariant()) { return $false }
        return Test-LeftoverSvg ([IO.File]::ReadAllText($_.FullName))
    } | ForEach-Object {
        $full = $_.FullName
        if ($full -like '*\browser\branding\skyfox\*') { return }
        $ext = $_.Extension.ToLowerInvariant()
        if ($ext -eq '.svg') {
            $text = [IO.File]::ReadAllText($full)
            if ($text.Contains($marker)) { return }
            Write-SkyFoxSvg $full $text
            $replaced.Add($full.Substring($Root.Length + 1))
            return
        }
        if ($ext -eq '.png') {
            $bytes = [IO.File]::ReadAllBytes($full)
            if ($bytes.Length -eq $logoBytes.Length) {
                $same = $true
                for ($i = 0; $i -lt $bytes.Length; $i++) {
                    if ($bytes[$i] -ne $logoBytes[$i]) { $same = $false; break }
                }
                if ($same) { return }
            }
        }
        $size = Get-RasterSize $full
        if ($ext -eq '.avif') {
            $ffprobe = Get-Command ffprobe -ErrorAction SilentlyContinue
            if ($ffprobe) {
                $probe = & $ffprobe.Source -v error -select_streams v:0 -show_entries stream=width,height -of csv=p=0:s=x $full
                if ($probe -match '^(\d+)x(\d+)$') {
                    $size = @{ W = [int]$Matches[1]; H = [int]$Matches[2] }
                }
            }
        }
        switch ($ext) {
            '.png' { Write-ResizedPng $full $size.W $size.H }
            '.gif' { Write-ResizedGif $full $size.W $size.H }
            '.avif' { Write-ResizedAvif $full $size.W $size.H }
            '.webp' { Write-ResizedWebp $full $size.W $size.H }
            '.ico' {
                $icoSrc = Join-Path $Root 'browser\branding\skyfox\firefox.ico'
                if (Test-Path -LiteralPath $icoSrc) {
                    Copy-Item -LiteralPath $icoSrc -Destination $full -Force
                }
                else {
                    Write-ResizedPng $full $size.W $size.H
                }
            }
            default { Write-ResizedPng $full $size.W $size.H }
        }
        $replaced.Add($full.Substring($Root.Length + 1))
    }
}

$logoImage.Dispose()
Write-Host ("Replaced {0} leftover graphics." -f $replaced.Count)
$replaced | ForEach-Object { Write-Host "  $_" }
