#Requires -Version 5.1
# Generates the SkyFox branding icons and images from the master artwork.
[CmdletBinding()]
param(
    [string] $Source,
    [string] $BrandingDir,
    [string] $AssetsDir
)

$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest

if ($PSVersionTable.PSEdition -eq 'Core') {
    $winPs = Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\powershell.exe'
    if (-not (Test-Path -LiteralPath $winPs)) {
        throw "Windows PowerShell 5.1 is required to build the icons."
    }
    $forward = @()
    foreach ($key in $PSBoundParameters.Keys) {
        $forward += "-$key", $PSBoundParameters[$key]
    }
    & $winPs -NoProfile -ExecutionPolicy Bypass -File $PSCommandPath @forward
    exit $LASTEXITCODE
}

Add-Type -AssemblyName System.Drawing

$here = if ($PSScriptRoot) { $PSScriptRoot } else { Split-Path -Parent $MyInvocation.MyCommand.Path }
$root = [IO.Path]::GetFullPath((Join-Path $here '..'))
if ([string]::IsNullOrWhiteSpace($Source)) {
    $Source = Join-Path $root 'Assets\SkyFox.png'
}
if ([string]::IsNullOrWhiteSpace($BrandingDir)) {
    $BrandingDir = Join-Path $root 'browser\branding\skyfox'
}
if ([string]::IsNullOrWhiteSpace($AssetsDir)) {
    $AssetsDir = Join-Path $root 'Assets'
}

$sourcePath = [IO.Path]::GetFullPath($Source)
$brandingPath = [IO.Path]::GetFullPath($BrandingDir)
$assetsPath = [IO.Path]::GetFullPath($AssetsDir)

if (-not (Test-Path -LiteralPath $sourcePath)) {
    throw "Icon source not found: $sourcePath"
}

New-Item -ItemType Directory -Force -Path $brandingPath | Out-Null
New-Item -ItemType Directory -Force -Path $assetsPath | Out-Null
New-Item -ItemType Directory -Force -Path (Join-Path $brandingPath 'content') | Out-Null
New-Item -ItemType Directory -Force -Path (Join-Path $brandingPath 'source') | Out-Null

$iconUtil = @'
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Drawing.Text;
using System.IO;
using System.Runtime.InteropServices;
using System.Text;

public static class SkyFoxIconUtil
{
    public static Bitmap LoadAndPunchBackground(string path)
    {
        using (var src = new Bitmap(path))
        using (var argb = new Bitmap(src.Width, src.Height, PixelFormat.Format32bppArgb))
        {
            using (var g = Graphics.FromImage(argb))
            {
                g.Clear(Color.Transparent);
                g.DrawImage(src, 0, 0, src.Width, src.Height);
            }
            PunchEdgeBackground(argb);
            return CropToContent(argb, 0.05f);
        }
    }

    static bool IsBackdrop(Color c)
    {
        if (c.A == 0) return true;
        int max = Math.Max(c.R, Math.Max(c.G, c.B));
        int min = Math.Min(c.R, Math.Min(c.G, c.B));
        int lum = (c.R * 30 + c.G * 59 + c.B * 11) / 100;
        return lum >= 228 && (max - min) <= 36;
    }

    static void PunchEdgeBackground(Bitmap bmp)
    {
        int w = bmp.Width;
        int h = bmp.Height;
        var data = bmp.LockBits(new Rectangle(0, 0, w, h), ImageLockMode.ReadWrite, PixelFormat.Format32bppArgb);
        try
        {
            int stride = data.Stride;
            byte[] buf = new byte[stride * h];
            Marshal.Copy(data.Scan0, buf, 0, buf.Length);
            bool[] seen = new bool[w * h];
            var q = new Queue<int>();

            Action<int, int> enqueue = (x, y) =>
            {
                if (x < 0 || y < 0 || x >= w || y >= h) return;
                int i = y * w + x;
                if (seen[i]) return;
                int o = y * stride + x * 4;
                var c = Color.FromArgb(buf[o + 3], buf[o + 2], buf[o + 1], buf[o]);
                if (!IsBackdrop(c)) return;
                seen[i] = true;
                q.Enqueue(i);
            };

            for (int x = 0; x < w; x++)
            {
                enqueue(x, 0);
                enqueue(x, h - 1);
            }
            for (int y = 0; y < h; y++)
            {
                enqueue(0, y);
                enqueue(w - 1, y);
            }

            int[] dx = new[] { -1, 0, 1, -1, 1, -1, 0, 1 };
            int[] dy = new[] { -1, -1, -1, 0, 0, 1, 1, 1 };
            while (q.Count > 0)
            {
                int i = q.Dequeue();
                int x = i % w;
                int y = i / w;
                int o = y * stride + x * 4;
                buf[o + 3] = 0;
                for (int k = 0; k < 8; k++) enqueue(x + dx[k], y + dy[k]);
            }

            Marshal.Copy(buf, 0, data.Scan0, buf.Length);
        }
        finally
        {
            bmp.UnlockBits(data);
        }
    }

    static Bitmap CropToContent(Bitmap src, float padRatio)
    {
        int minX = src.Width, minY = src.Height, maxX = -1, maxY = -1;
        for (int y = 0; y < src.Height; y++)
        {
            for (int x = 0; x < src.Width; x++)
            {
                if (src.GetPixel(x, y).A < 16) continue;
                if (x < minX) minX = x;
                if (y < minY) minY = y;
                if (x > maxX) maxX = x;
                if (y > maxY) maxY = y;
            }
        }
        if (maxX < minX)
        {
            return new Bitmap(src);
        }

        int box = Math.Max(maxX - minX + 1, maxY - minY + 1);
        int pad = Math.Max(8, (int)(box * padRatio));
        int side = box + pad * 2;
        int dx = (side - (maxX - minX + 1)) / 2;
        int dy = (side - (maxY - minY + 1)) / 2;
        var dest = new Bitmap(side, side, PixelFormat.Format32bppArgb);
        using (var g = Graphics.FromImage(dest))
        {
            g.Clear(Color.Transparent);
            g.DrawImage(src,
                new Rectangle(dx, dy, maxX - minX + 1, maxY - minY + 1),
                new Rectangle(minX, minY, maxX - minX + 1, maxY - minY + 1),
                GraphicsUnit.Pixel);
        }
        src.Dispose();
        return dest;
    }

    public static Bitmap CropHead(Bitmap src)
    {
        int w = src.Width;
        int h = src.Height;
        int cropW = Math.Max(8, (int)(w * 0.78));
        int cropH = Math.Max(8, (int)(h * 0.60));
        int x = (w - cropW) / 2;
        int y = Math.Max(0, (int)(h * 0.02));
        var dest = new Bitmap(cropW, cropH, PixelFormat.Format32bppArgb);
        using (var g = Graphics.FromImage(dest))
        {
            g.Clear(Color.Transparent);
            g.InterpolationMode = InterpolationMode.HighQualityBicubic;
            g.DrawImage(src, new Rectangle(0, 0, cropW, cropH),
                new Rectangle(x, y, cropW, cropH), GraphicsUnit.Pixel);
        }
        return dest;
    }

    public static Bitmap Resize(Bitmap src, int size)
    {
        var dest = new Bitmap(size, size, PixelFormat.Format32bppArgb);
        using (var g = Graphics.FromImage(dest))
        {
            g.Clear(Color.Transparent);
            g.CompositingMode = CompositingMode.SourceCopy;
            g.CompositingQuality = CompositingQuality.HighQuality;
            g.InterpolationMode = InterpolationMode.HighQualityBicubic;
            g.PixelOffsetMode = PixelOffsetMode.HighQuality;
            g.SmoothingMode = SmoothingMode.HighQuality;
            g.DrawImage(src, new Rectangle(0, 0, size, size));
        }
        return dest;
    }

    public static Bitmap OnSquare(Bitmap src, int size, Color back)
    {
        var dest = new Bitmap(size, size, PixelFormat.Format32bppArgb);
        using (var g = Graphics.FromImage(dest))
        {
            g.Clear(back);
            g.InterpolationMode = InterpolationMode.HighQualityBicubic;
            g.PixelOffsetMode = PixelOffsetMode.HighQuality;
            g.SmoothingMode = SmoothingMode.HighQuality;
            int inset = Math.Max(4, size / 10);
            g.DrawImage(src, new Rectangle(inset, inset, size - inset * 2, size - inset * 2));
        }
        return dest;
    }

    public static Bitmap OnCanvas(Bitmap src, int width, int height, Color back, float fill)
    {
        var dest = new Bitmap(width, height, PixelFormat.Format24bppRgb);
        using (var g = Graphics.FromImage(dest))
        {
            g.Clear(back);
            g.InterpolationMode = InterpolationMode.HighQualityBicubic;
            g.PixelOffsetMode = PixelOffsetMode.HighQuality;
            g.SmoothingMode = SmoothingMode.HighQuality;
            int size = (int)(Math.Min(width, height) * fill);
            int x = (width - size) / 2;
            int y = (height - size) / 2;
            g.DrawImage(src, new Rectangle(x, y, size, size));
        }
        return dest;
    }

    public static Bitmap HeaderWithCaption(Bitmap src, int width, int height, Color back, bool iconLeft)
    {
        var dest = new Bitmap(width, height, PixelFormat.Format24bppRgb);
        using (var g = Graphics.FromImage(dest))
        {
            g.Clear(back);
            g.InterpolationMode = InterpolationMode.HighQualityBicubic;
            g.PixelOffsetMode = PixelOffsetMode.HighQuality;
            g.SmoothingMode = SmoothingMode.AntiAlias;
            g.TextRenderingHint = TextRenderingHint.AntiAliasGridFit;
            int pad = 4;
            int iconBox = height - pad * 2;
            float scale = Math.Min((float)iconBox / src.Width, (float)iconBox / src.Height);
            int dw = (int)(src.Width * scale);
            int dh = (int)(src.Height * scale);
            int iconX = iconLeft ? pad : width - pad - dw;
            int iconY = (height - dh) / 2;
            g.DrawImage(src, new Rectangle(iconX, iconY, dw, dh));
            using (var font = new Font("Segoe UI", 11, FontStyle.Bold))
            using (var brush = new SolidBrush(Color.White))
            using (var sf = new StringFormat())
            {
                sf.LineAlignment = StringAlignment.Center;
                RectangleF textRect;
                if (iconLeft)
                {
                    sf.Alignment = StringAlignment.Near;
                    textRect = new RectangleF(iconX + dw + 4, 0, width - iconX - dw - 8, height);
                }
                else
                {
                    sf.Alignment = StringAlignment.Far;
                    textRect = new RectangleF(4, 0, iconX - 8, height);
                }
                g.DrawString("SkyFox", font, brush, textRect, sf);
            }
        }
        return dest;
    }

    public static Bitmap SidebarWithCaption(Bitmap src, int width, int height, Color back)
    {
        var dest = new Bitmap(width, height, PixelFormat.Format24bppRgb);
        using (var g = Graphics.FromImage(dest))
        {
            g.Clear(back);
            g.InterpolationMode = InterpolationMode.HighQualityBicubic;
            g.PixelOffsetMode = PixelOffsetMode.HighQuality;
            g.SmoothingMode = SmoothingMode.HighQuality;
            g.TextRenderingHint = TextRenderingHint.AntiAliasGridFit;
            int captionH = 34;
            int availH = height - captionH;
            float scale = Math.Min((float)width / src.Width, (float)availH / src.Height);
            int dw = (int)(src.Width * scale);
            int dh = (int)(src.Height * scale);
            g.DrawImage(src, new Rectangle((width - dw) / 2, (availH - dh) / 2, dw, dh));
            using (var font = new Font("Segoe UI", Math.Max(9, width / 9), FontStyle.Bold))
            using (var brush = new SolidBrush(Color.White))
            using (var sf = new StringFormat())
            {
                sf.Alignment = StringAlignment.Center;
                g.DrawString("SkyFox", font, brush, new RectangleF(0, height - captionH, width, captionH), sf);
            }
        }
        return dest;
    }

    public static Bitmap StubBackground(Bitmap src, int width, int height, Color back)
    {
        var dest = new Bitmap(width, height, PixelFormat.Format24bppRgb);
        using (var g = Graphics.FromImage(dest))
        {
            g.Clear(back);
            g.InterpolationMode = InterpolationMode.HighQualityBicubic;
            g.PixelOffsetMode = PixelOffsetMode.HighQuality;
            int maxW = (int)(width * 0.34);
            int maxH = (int)(height * 0.46);
            float scale = Math.Min((float)maxW / src.Width, (float)maxH / src.Height);
            int dw = (int)(src.Width * scale);
            int dh = (int)(src.Height * scale);
            g.DrawImage(src, new Rectangle(width - dw - 40, height - dh - 28, dw, dh));
        }
        return dest;
    }

    public static void SavePng(Bitmap bmp, string path)
    {
        bmp.Save(path, ImageFormat.Png);
    }

    public static void SaveBmp24(Bitmap bmp, string path)
    {
        using (var flat = new Bitmap(bmp.Width, bmp.Height, PixelFormat.Format24bppRgb))
        using (var g = Graphics.FromImage(flat))
        {
            g.Clear(Color.White);
            g.DrawImage(bmp, 0, 0, bmp.Width, bmp.Height);
            flat.Save(path, ImageFormat.Bmp);
        }
    }

    public static void SaveJpeg(Bitmap bmp, string path)
    {
        bmp.Save(path, ImageFormat.Jpeg);
    }

    public static void SaveIco(Bitmap[] frames, string path)
    {
        using (var fs = File.Create(path))
        using (var bw = new BinaryWriter(fs))
        {
            bw.Write((ushort)0);
            bw.Write((ushort)1);
            bw.Write((ushort)frames.Length);
            var blobs = new List<byte[]>();
            foreach (var frame in frames)
                blobs.Add(frame.Width >= 256 ? EncodePng(frame) : EncodeBmp32(frame));

            int offset = 6 + 16 * frames.Length;
            for (int i = 0; i < frames.Length; i++)
            {
                int s = frames[i].Width;
                bw.Write((byte)(s >= 256 ? 0 : s));
                bw.Write((byte)(s >= 256 ? 0 : s));
                bw.Write((byte)0);
                bw.Write((byte)0);
                bw.Write((ushort)1);
                bw.Write((ushort)32);
                bw.Write(blobs[i].Length);
                bw.Write(offset);
                offset += blobs[i].Length;
            }
            foreach (var blob in blobs)
                bw.Write(blob);
        }
    }

    static void WriteInt32(byte[] buf, int offset, int value)
    {
        buf[offset] = (byte)value;
        buf[offset + 1] = (byte)(value >> 8);
        buf[offset + 2] = (byte)(value >> 16);
        buf[offset + 3] = (byte)(value >> 24);
    }

    static void WriteInt16(byte[] buf, int offset, int value)
    {
        buf[offset] = (byte)value;
        buf[offset + 1] = (byte)(value >> 8);
    }

    static byte[] EncodeBmp32(Bitmap bmp)
    {
        int w = bmp.Width;
        int h = bmp.Height;
        int xorStride = w * 4;
        int andStride = ((w + 31) / 32) * 4;
        int xorSize = xorStride * h;
        int andSize = andStride * h;
        byte[] blob = new byte[40 + xorSize + andSize];
        WriteInt32(blob, 0, 40);
        WriteInt32(blob, 4, w);
        WriteInt32(blob, 8, h * 2);
        WriteInt16(blob, 12, 1);
        WriteInt16(blob, 14, 32);

        for (int y = 0; y < h; y++)
        {
            int destY = h - 1 - y;
            for (int x = 0; x < w; x++)
            {
                Color c = bmp.GetPixel(x, y);
                int o = 40 + destY * xorStride + x * 4;
                blob[o] = c.B;
                blob[o + 1] = c.G;
                blob[o + 2] = c.R;
                blob[o + 3] = c.A;
            }
        }

        int andOff = 40 + xorSize;
        for (int y = 0; y < h; y++)
        {
            int destY = h - 1 - y;
            for (int x = 0; x < w; x++)
            {
                if (bmp.GetPixel(x, y).A >= 16) continue;
                int o = andOff + destY * andStride + (x / 8);
                blob[o] |= (byte)(1 << (7 - (x % 8)));
            }
        }
        return blob;
    }

    static byte[] EncodePng(Bitmap bmp)
    {
        using (var ms = new MemoryStream())
        {
            bmp.Save(ms, ImageFormat.Png);
            return ms.ToArray();
        }
    }

    static void WriteUInt32BE(Stream stream, uint value)
    {
        stream.WriteByte((byte)(value >> 24));
        stream.WriteByte((byte)(value >> 16));
        stream.WriteByte((byte)(value >> 8));
        stream.WriteByte((byte)value);
    }

    public static void SaveIcns(string path, string[] types, Bitmap[] frames)
    {
        if (types.Length != frames.Length)
            throw new ArgumentException("ICNS types and frames must match.");
        var chunks = new MemoryStream();
        for (int i = 0; i < types.Length; i++)
        {
            byte[] png = EncodePng(frames[i]);
            byte[] type = Encoding.ASCII.GetBytes(types[i]);
            chunks.Write(type, 0, 4);
            WriteUInt32BE(chunks, (uint)(8 + png.Length));
            chunks.Write(png, 0, png.Length);
        }
        using (var fs = File.Create(path))
        {
            byte[] magic = Encoding.ASCII.GetBytes("icns");
            fs.Write(magic, 0, 4);
            WriteUInt32BE(fs, (uint)(8 + chunks.Length));
            chunks.Position = 0;
            chunks.CopyTo(fs);
        }
    }
}
'@

Add-Type -TypeDefinition $iconUtil -ReferencedAssemblies @('System.Drawing')

Write-Host "Processing $sourcePath"

$master = [SkyFoxIconUtil]::LoadAndPunchBackground($sourcePath)
$masterPng = Join-Path $brandingPath 'source\skyfox-icon-master.png'
[SkyFoxIconUtil]::SavePng($master, $masterPng)

$head = [SkyFoxIconUtil]::CropHead($master)
$pngSizes = @(16, 22, 24, 32, 48, 64, 128, 256)
foreach ($size in $pngSizes) {
    $src = if ($size -le 48) { $head } else { $master }
    $bmp = [SkyFoxIconUtil]::Resize($src, $size)
    [SkyFoxIconUtil]::SavePng($bmp, (Join-Path $brandingPath ("default{0}.png" -f $size)))
    $bmp.Dispose()
}

$content = Join-Path $brandingPath 'content'
foreach ($pair in @(
        @{ Size = 256; Name = 'about-logo.png' },
        @{ Size = 512; Name = 'about-logo@2x.png' },
        @{ Size = 256; Name = 'about-logo-private.png' },
        @{ Size = 512; Name = 'about-logo-private@2x.png' },
        @{ Size = 210; Name = 'about.png' }
    )) {
    $bmp = [SkyFoxIconUtil]::Resize($master, $pair.Size)
    [SkyFoxIconUtil]::SavePng($bmp, (Join-Path $content $pair.Name))
    $bmp.Dispose()
}

$sky = [Drawing.Color]::FromArgb(255, 46, 107, 166)
$navy = [Drawing.Color]::FromArgb(255, 26, 40, 58)
$ve150 = [SkyFoxIconUtil]::OnSquare($master, 150, $sky)
$ve70 = [SkyFoxIconUtil]::OnSquare($master, 70, $sky)
$pb150 = [SkyFoxIconUtil]::OnSquare($master, 150, $navy)
$pb70 = [SkyFoxIconUtil]::OnSquare($master, 70, $navy)
[SkyFoxIconUtil]::SavePng($ve150, (Join-Path $brandingPath 'VisualElements_150.png'))
[SkyFoxIconUtil]::SavePng($ve70, (Join-Path $brandingPath 'VisualElements_70.png'))
[SkyFoxIconUtil]::SavePng($pb150, (Join-Path $brandingPath 'PrivateBrowsing_150.png'))
[SkyFoxIconUtil]::SavePng($pb70, (Join-Path $brandingPath 'PrivateBrowsing_70.png'))
$ve150.Dispose(); $ve70.Dispose(); $pb150.Dispose(); $pb70.Dispose()

$ico16 = [SkyFoxIconUtil]::Resize($head, 16)
$ico24 = [SkyFoxIconUtil]::Resize($head, 24)
$ico32 = [SkyFoxIconUtil]::Resize($head, 32)
$ico48 = [SkyFoxIconUtil]::Resize($head, 48)
$ico64 = [SkyFoxIconUtil]::Resize($master, 64)
$ico256 = [SkyFoxIconUtil]::Resize($master, 256)

$xpFrames = [Drawing.Bitmap[]]@($ico16, $ico24, $ico32, $ico48, $ico256)
$mainIco = Join-Path $brandingPath 'firefox.ico'
[SkyFoxIconUtil]::SaveIco($xpFrames, $mainIco)
[SkyFoxIconUtil]::SaveIco([Drawing.Bitmap[]]@($ico64), (Join-Path $brandingPath 'firefox64.ico'))
[SkyFoxIconUtil]::SaveIco($xpFrames, (Join-Path $brandingPath 'document.ico'))
[SkyFoxIconUtil]::SaveIco([Drawing.Bitmap[]]@($ico16, $ico32), (Join-Path $brandingPath 'document_pdf.ico'))
[SkyFoxIconUtil]::SaveIco([Drawing.Bitmap[]]@($ico16, $ico32), (Join-Path $brandingPath 'newtab.ico'))
[SkyFoxIconUtil]::SaveIco([Drawing.Bitmap[]]@($ico16, $ico32), (Join-Path $brandingPath 'newwindow.ico'))
[SkyFoxIconUtil]::SaveIco([Drawing.Bitmap[]]@($ico16, $ico32, $ico48), (Join-Path $brandingPath 'pbmode.ico'))
[SkyFoxIconUtil]::SaveIco($xpFrames, (Join-Path $assetsPath 'SkyFox.ico'))

$navyBrand = [Drawing.Color]::FromArgb(255, 26, 51, 88)
$watermark = [SkyFoxIconUtil]::SidebarWithCaption($master, 164, 314, $navyBrand)
$header = [SkyFoxIconUtil]::HeaderWithCaption($master, 150, 57, $navyBrand, $false)
$headerRtl = [SkyFoxIconUtil]::HeaderWithCaption($master, 150, 57, $navyBrand, $true)
$bg = [SkyFoxIconUtil]::StubBackground($master, 960, 540, $navyBrand)
[SkyFoxIconUtil]::SaveBmp24($watermark, (Join-Path $brandingPath 'wizWatermark.bmp'))
[SkyFoxIconUtil]::SaveBmp24($header, (Join-Path $brandingPath 'wizHeader.bmp'))
[SkyFoxIconUtil]::SaveBmp24($headerRtl, (Join-Path $brandingPath 'wizHeaderRTL.bmp'))
[SkyFoxIconUtil]::SavePng($bg, (Join-Path $brandingPath 'background.png'))
$headerRtl.Dispose()

$stubDir = Join-Path $brandingPath 'stubinstaller'
New-Item -ItemType Directory -Force -Path $stubDir | Out-Null
[SkyFoxIconUtil]::SaveJpeg($bg, (Join-Path $stubDir 'bgstub.jpg'))

$distroPath = Join-Path $root 'browser\app\distribution'
New-Item -ItemType Directory -Force -Path $distroPath | Out-Null
[SkyFoxIconUtil]::SaveBmp24($watermark, (Join-Path $distroPath 'modern-wizard.bmp'))
[SkyFoxIconUtil]::SaveBmp24($header, (Join-Path $distroPath 'modern-header.bmp'))

$icns16 = [SkyFoxIconUtil]::Resize($head, 16)
$icns32 = [SkyFoxIconUtil]::Resize($head, 32)
$icns64 = [SkyFoxIconUtil]::Resize($master, 64)
$icns128 = [SkyFoxIconUtil]::Resize($master, 128)
$icns256 = [SkyFoxIconUtil]::Resize($master, 256)
$icns512 = [SkyFoxIconUtil]::Resize($master, 512)
$icns1024 = [SkyFoxIconUtil]::Resize($master, 1024)
$icnsTypes = [string[]]@('icp4', 'icp5', 'ic11', 'ic12', 'ic07', 'ic13', 'ic08', 'ic14', 'ic09', 'ic10')
$icnsFrames = [Drawing.Bitmap[]]@($icns16, $icns32, $icns32, $icns64, $icns128, $icns256, $icns256, $icns512, $icns512, $icns1024)
[SkyFoxIconUtil]::SaveIcns((Join-Path $brandingPath 'firefox.icns'), $icnsTypes, $icnsFrames)
[SkyFoxIconUtil]::SaveIcns((Join-Path $brandingPath 'document.icns'), $icnsTypes, $icnsFrames)
[SkyFoxIconUtil]::SaveIcns((Join-Path $brandingPath 'fileBookmark.icns'), $icnsTypes, $icnsFrames)
$assetsCar = Join-Path $brandingPath 'Assets.car'
if (-not (Test-Path -LiteralPath $assetsCar)) {
    [IO.File]::WriteAllBytes($assetsCar, [byte[]](0x62, 0x6F, 0x6D, 0x53, 0x74, 0x6F, 0x72, 0x65))
}
$icns16.Dispose(); $icns32.Dispose(); $icns64.Dispose(); $icns128.Dispose(); $icns256.Dispose(); $icns512.Dispose(); $icns1024.Dispose()

$setupIco = Join-Path $brandingPath 'firefox.ico'
Copy-Item -LiteralPath $setupIco -Destination (Join-Path $root 'other-licenses\7zstub\firefox\setup.ico') -Force
$nsisDir = Join-Path $root 'toolkit\mozapps\installer\windows\nsis'
New-Item -ItemType Directory -Force -Path $nsisDir | Out-Null
Copy-Item -LiteralPath $setupIco -Destination (Join-Path $nsisDir 'setup.ico') -Force

$watermark.Dispose(); $header.Dispose(); $bg.Dispose()
$ico16.Dispose(); $ico24.Dispose(); $ico32.Dispose(); $ico48.Dispose(); $ico64.Dispose(); $ico256.Dispose()
$head.Dispose()
$master.Dispose()

Write-Host "Wrote SkyFox icons under $brandingPath and $assetsPath"
