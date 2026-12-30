#Requires -Version 5.1
# Replaces the icon resource of a Windows executable.
[CmdletBinding()]
param(
    [Parameter(Mandatory = $true)]
    [string] $Icon,
    [Parameter(Mandatory = $true)]
    [string] $Target
)

$ErrorActionPreference = 'Continue'
if ($PSVersionTable.PSEdition -eq 'Core') {
    $winPs = Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\powershell.exe'
    & $winPs -NoProfile -ExecutionPolicy Bypass -File $PSCommandPath -Icon $Icon -Target $Target
    exit $LASTEXITCODE
}

if (-not ('PeIconStamp' -as [type])) {
Add-Type -TypeDefinition @'
using System;
using System.IO;
using System.Runtime.InteropServices;

public static class PeIconStamp {
    [DllImport("kernel32.dll", SetLastError = true, CharSet = CharSet.Unicode)]
    static extern IntPtr BeginUpdateResource(string fileName, bool deleteExisting);

    [DllImport("kernel32.dll", SetLastError = true)]
    static extern bool UpdateResource(IntPtr hUpdate, IntPtr type, IntPtr name,
        ushort language, byte[] data, uint dataSize);

    [DllImport("kernel32.dll", SetLastError = true)]
    static extern bool EndUpdateResource(IntPtr hUpdate, bool discard);

    const int RT_ICON = 3;
    const int RT_GROUP_ICON = 14;

    public static void Stamp(string exePath, string icoPath) {
        byte[] ico = File.ReadAllBytes(icoPath);
        if (ico.Length < 6 || BitConverter.ToUInt16(ico, 0) != 0 ||
            BitConverter.ToUInt16(ico, 2) != 1) {
            throw new InvalidDataException("Not an ICO file: " + icoPath);
        }
        int count = BitConverter.ToUInt16(ico, 4);
        if (count < 1) {
            throw new InvalidDataException("ICO has no images: " + icoPath);
        }

        IntPtr update = BeginUpdateResource(exePath, false);
        if (update == IntPtr.Zero) {
            throw new IOException("Cannot open " + exePath + " (is it running?)");
        }
        bool ok = false;
        try {
            using (var grp = new MemoryStream()) {
                grp.Write(ico, 0, 6);
                for (int i = 0; i < count; i++) {
                    int entry = 6 + i * 16;
                    grp.Write(ico, entry, 12);
                    ushort id = (ushort)(i + 1);
                    grp.Write(BitConverter.GetBytes(id), 0, 2);
                    int imgSize = BitConverter.ToInt32(ico, entry + 8);
                    int imgOff = BitConverter.ToInt32(ico, entry + 12);
                    byte[] img = new byte[imgSize];
                    Buffer.BlockCopy(ico, imgOff, img, 0, imgSize);
                    if (!UpdateResource(update, (IntPtr)RT_ICON, (IntPtr)id, 0x409,
                            img, (uint)img.Length)) {
                        throw new IOException("UpdateResource icon " + id + " failed");
                    }
                }
                byte[] group = grp.ToArray();
                if (!UpdateResource(update, (IntPtr)RT_GROUP_ICON, (IntPtr)1, 0x409,
                        group, (uint)group.Length)) {
                    throw new IOException("UpdateResource group failed");
                }
            }
            ok = EndUpdateResource(update, false);
            update = IntPtr.Zero;
            if (!ok) {
                throw new IOException("EndUpdateResource failed for " + exePath);
            }
        } finally {
            if (update != IntPtr.Zero) {
                EndUpdateResource(update, true);
            }
        }
    }
}
'@
}

$iconPath = [IO.Path]::GetFullPath($Icon)
if (-not (Test-Path -LiteralPath $iconPath)) {
    throw "Icon not found: $iconPath"
}

if (-not (Test-Path -LiteralPath $Target)) {
    throw "Target not found: $Target"
}
[PeIconStamp]::Stamp($Target, $iconPath)
Write-Host "Icon: $Target"
