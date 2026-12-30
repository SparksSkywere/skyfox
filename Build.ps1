#Requires -Version 5.1
<#
.SYNOPSIS
    Builds SkyFox on Windows and writes Dist\Installer.exe.
    Linux and macOS packages are built with Build.sh on those systems.

    On any Windows machine this script installs missing pieces of the
    Firefox build environment (MozillaBuild, Visual C++, Rust) into
    per-machine or per-user locations. Nothing is hardcoded to one PC.

.PARAMETER Configuration
    Release (default) or Debug.

.PARAMETER Bootstrap
    Force mach bootstrap even if this user already has toolchains.

.PARAMETER Icons
    Rebuild branding and Dist icons from the master artwork.

.PARAMETER Clean
    Delete obj-skyfox and generated caches first.

.PARAMETER SkipBuild
    Build Dist\Installer.exe from an existing obj-skyfox package without compiling.

.PARAMETER VerboseBuild
    Pass -v to mach so every compiler command is printed. Off by default;
    verbose mode dumps thousands of -Wno-error flags and rustc diagnostics.

.PARAMETER Jobs
    Parallel build jobs passed to mach. Default is the machine CPU count.

.PARAMETER Push
    Upload every Windows, Linux and macOS package in Dist to the matching GitHub release.

.PARAMETER All
    After the Windows build, look for Linux and macOS packages in Dist as well. With -Push, those packages must be present.

.EXAMPLE
    .\Build.ps1
.EXAMPLE
    .\Build.ps1 -Configuration Debug -Bootstrap
.EXAMPLE
    .\Build.ps1 -Clean -Icons
.EXAMPLE
    .\Build.ps1 -All -Push
#>
[CmdletBinding()]
param(
    [ValidateSet('Release', 'Debug')]
    [string] $Configuration = 'Release',

    [switch] $Bootstrap,
    [switch] $Icons,
    [switch] $Clean,
    [switch] $SkipBuild,
    [switch] $VerboseBuild,
    [switch] $Push,
    [switch] $All,

    [ValidateRange(1, 1024)]
    [int] $Jobs = [Environment]::ProcessorCount
)

$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
[Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12

$Root = if ($PSScriptRoot) { $PSScriptRoot } else { Split-Path -Parent $MyInvocation.MyCommand.Path }
$Root = [IO.Path]::GetFullPath($Root)
Set-Location -LiteralPath $Root
[Environment]::CurrentDirectory = $Root

# cmd.exe refuses a UNC working directory unless this user setting is on.
# NSS gyp and other build steps start cmd in the source tree, so enable it
# only when the tree lives on a network share.
$rootDrive = [IO.Path]::GetPathRoot($Root)
if ($Root.StartsWith('\\') -or ([IO.DriveInfo]::new($rootDrive).DriveType -eq 'Network')) {
    $cmdKey = 'HKCU:\Software\Microsoft\Command Processor'
    if (-not (Test-Path -LiteralPath $cmdKey)) {
        New-Item -Path $cmdKey | Out-Null
    }
    Set-ItemProperty -LiteralPath $cmdKey -Name DisableUNCCheck -Type DWord -Value 1
}

$Mozconfig = 'build\mozconfig.skyfox'
$ObjDir = 'obj-skyfox'
$DistRoot = 'Dist'
$IconScript = 'scripts\New-SkyFoxIcons.ps1'
$GraphicsScript = 'scripts\Replace-SkyFoxGraphics.ps1'
$MozillaBuildUrl = 'https://ftp.mozilla.org/pub/mozilla/libraries/win32/MozillaBuildSetup-Latest.exe'
$VsBuildToolsUrl = 'https://aka.ms/vs/17/release/vs_BuildTools.exe'
$RustupUrl = 'https://static.rust-lang.org/rustup/dist/x86_64-pc-windows-msvc/rustup-init.exe'

if (-not (Test-Path -LiteralPath $Mozconfig)) {
    throw "Missing $Mozconfig"
}
if (-not (Test-Path -LiteralPath 'mach')) {
    throw "Missing mach in $Root"
}
if ($SkipBuild -and $Clean) {
    throw "-SkipBuild and -Clean cannot be used together."
}

function Write-Step {
    param([string] $Message)
    Write-Host ""
    Write-Host "=== $Message ===" -ForegroundColor Cyan
}

function Test-IsAdmin {
    $id = [Security.Principal.WindowsIdentity]::GetCurrent()
    $prin = New-Object Security.Principal.WindowsPrincipal($id)
    return $prin.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
}

function Test-NoSpacePath {
    param([string] $Path)
    return -not [string]::IsNullOrWhiteSpace($Path) -and $Path -notmatch ' '
}

# Each download gets its own directory so a stale or planted file in %TEMP%
# is never run.
function New-DownloadPath {
    param([string] $Name)
    $dir = Join-Path $env:TEMP ('skyfox-' + [guid]::NewGuid().ToString('N'))
    New-Item -ItemType Directory -Path $dir | Out-Null
    return Join-Path $dir $Name
}

function Remove-Download {
    param([string] $Path)
    Remove-Item -LiteralPath (Split-Path -Parent $Path) -Recurse -Force -ErrorAction SilentlyContinue
}

# Downloads an installer and checks it before it is executed. Signed
# installers must carry a valid signature from $Signer; unsigned ones must
# match the SHA-256 published next to them.
function Get-DownloadFile {
    param(
        [string] $Url,
        [string] $OutFile,
        [string] $Signer,
        [switch] $Sha256Sidecar,
        [int] $MinBytes = 200KB
    )
    $prev = $ProgressPreference
    $ProgressPreference = 'SilentlyContinue'
    try {
        Invoke-WebRequest -Uri $Url -OutFile $OutFile -UseBasicParsing
        if (-not (Test-Path -LiteralPath $OutFile) -or (Get-Item -LiteralPath $OutFile).Length -lt $MinBytes) {
            throw "Download failed or was too small: $Url"
        }
        if ($Signer) {
            $sig = Get-AuthenticodeSignature -LiteralPath $OutFile
            if ($sig.Status -ne 'Valid' -or $sig.SignerCertificate.Subject -notmatch [regex]::Escape("O=$Signer")) {
                throw "Installer from $Url is not validly signed by $Signer."
            }
        }
        if ($Sha256Sidecar) {
            $expected = (Invoke-WebRequest -Uri "$Url.sha256" -UseBasicParsing).Content
            if ($expected -is [byte[]]) {
                $expected = [Text.Encoding]::ASCII.GetString($expected)
            }
            $expected = ($expected.Trim() -split '\s+')[0]
            $actual = (Get-FileHash -LiteralPath $OutFile -Algorithm SHA256).Hash
            if ($actual -ne $expected) {
                throw "Checksum mismatch for $Url."
            }
        }
    }
    finally {
        $ProgressPreference = $prev
    }
}

function Invoke-ElevatedProcess {
    param(
        [string] $FilePath,
        [string[]] $ArgumentList
    )
    $start = @{ FilePath = $FilePath; Wait = $true; PassThru = $true }
    if ($ArgumentList -and $ArgumentList.Count) {
        $start.ArgumentList = $ArgumentList
    }
    if (-not (Test-IsAdmin)) {
        $start.Verb = 'RunAs'
    }
    $p = Start-Process @start
    return $p.ExitCode
}

# Junctions need no elevation on a writable parent, so try that first.
function Invoke-LinkCommand {
    param([string] $Command)
    $cmdExe = Join-Path $env:SystemRoot 'System32\cmd.exe'
    $cmdArgs = "/d /s /c `"$Command`""
    $p = Start-Process -FilePath $cmdExe -ArgumentList $cmdArgs -Wait -PassThru -WindowStyle Hidden
    if ($p.ExitCode -eq 0) {
        return 0
    }
    return Invoke-ElevatedProcess -FilePath $cmdExe -ArgumentList @($cmdArgs)
}

# Points a space-free junction at $Target, replacing a stale junction.
function Set-Junction {
    param(
        [string] $Link,
        [string] $Target
    )
    $existing = Get-Item -LiteralPath $Link -Force -ErrorAction SilentlyContinue
    if ($existing) {
        if ($existing.LinkType -ne 'Junction') {
            throw "$Link exists and is not a junction. Move it aside and rerun Build.ps1."
        }
        $current = @($existing.Target) | ForEach-Object { "$_".TrimEnd('\') }
        if ($current -contains $Target.TrimEnd('\')) {
            return
        }
        if ((Invoke-LinkCommand "rmdir `"$Link`"") -ne 0) {
            throw "Could not replace the junction at $Link"
        }
    }
    if ((Invoke-LinkCommand "mklink /J `"$Link`" `"$Target`"") -ne 0) {
        throw "Could not create the junction $Link -> $Target"
    }
}

function Test-MozillaBuildRoot {
    param([string] $Path)
    if ([string]::IsNullOrWhiteSpace($Path)) {
        return $false
    }
    $full = [IO.Path]::GetFullPath($Path)
    return (Test-Path -LiteralPath (Join-Path $full 'start-shell.bat'))
}

function Get-MozillaBuildPath {
    $candidates = @()
    if (-not [string]::IsNullOrWhiteSpace($env:MOZILLABUILD)) {
        $candidates += $env:MOZILLABUILD
    }
    $parent = Split-Path -Parent $Root
    $candidates += @(
        (Join-Path $env:SystemDrive 'mozilla-build'),
        (Join-Path $Root 'mozilla-build'),
        (Join-Path $parent 'mozilla-build')
    )
    foreach ($scope in @($env:LOCALAPPDATA, $env:ProgramFiles, ${env:ProgramFiles(x86)})) {
        if (-not [string]::IsNullOrWhiteSpace($scope)) {
            $candidates += (Join-Path $scope 'mozilla-build')
        }
    }

    foreach ($path in $candidates) {
        if ([string]::IsNullOrWhiteSpace($path)) {
            continue
        }
        try {
            $full = [IO.Path]::GetFullPath($path)
        }
        catch {
            continue
        }
        if (Test-MozillaBuildRoot $full) {
            return $full
        }
    }
    return $null
}

function Get-MozillaBuildInstallRoots {
    $preferred = @(
        (Join-Path $env:SystemDrive 'mozilla-build'),
        (Join-Path (Split-Path -Parent $Root) 'mozilla-build'),
        (Join-Path $Root 'mozilla-build')
    )
    $roots = @()
    foreach ($path in $preferred) {
        if (Test-NoSpacePath $path) {
            $roots += [IO.Path]::GetFullPath($path)
        }
    }
    if (-not $roots.Count) {
        throw "Cannot install MozillaBuild: the source path '$Root' contains a space, and no space-free install location is available."
    }
    return $roots
}

function Test-CanCreateDirectory {
    param([string] $Path)
    try {
        $parent = Split-Path -Parent $Path
        if (-not (Test-Path -LiteralPath $parent)) {
            New-Item -ItemType Directory -Force -Path $parent | Out-Null
        }
        if (-not (Test-Path -LiteralPath $Path)) {
            New-Item -ItemType Directory -Force -Path $Path -ErrorAction Stop | Out-Null
        }
        return $true
    }
    catch {
        return $false
    }
}

function Wait-MozillaBuildRoot {
    param([string] $Path)
    $deadline = (Get-Date).AddMinutes(5)
    while (-not (Test-MozillaBuildRoot $Path) -and (Get-Date) -lt $deadline) {
        Start-Sleep -Seconds 2
    }
    return (Test-MozillaBuildRoot $Path)
}

function Install-MozillaBuild {
    $setup = New-DownloadPath 'MozillaBuildSetup.exe'
    Write-Host "MozillaBuild is missing. Downloading $MozillaBuildUrl"
    try {
        Get-DownloadFile -Url $MozillaBuildUrl -OutFile $setup -Signer 'Mozilla Corporation'

        foreach ($dest in Get-MozillaBuildInstallRoots) {
            Write-Host "Installing MozillaBuild to $dest"
            $elevate = -not (Test-CanCreateDirectory $dest)
            # NSIS: /S silent, /D=path must be last and unquoted.
            $arg = @('/S', "/D=$dest")
            if ($elevate) {
                $code = Invoke-ElevatedProcess -FilePath $setup -ArgumentList $arg
            }
            else {
                $p = Start-Process -FilePath $setup -ArgumentList $arg -Wait -PassThru
                $code = $p.ExitCode
            }
            if ($null -ne $code -and $code -ne 0) {
                Write-Host "MozillaBuild installer exited $code for $dest"
                continue
            }
            if (Wait-MozillaBuildRoot $dest) {
                return $dest
            }
            Write-Host "Installer finished but $dest is not a MozillaBuild root."
        }
    }
    finally {
        Remove-Download $setup
    }
    throw "MozillaBuild could not be installed. Allow the installer to run, or set MOZILLABUILD to an existing copy."
}

function Use-MozillaBuild {
    param([string] $Path)
    $full = [IO.Path]::GetFullPath($Path)
    if (-not (Test-NoSpacePath $full)) {
        throw "MozillaBuild is at '$full', which contains a space. Move it to a path without spaces."
    }
    $env:MOZILLABUILD = $full
    $bin = Join-Path $full 'bin'
    $msys = Join-Path $full 'msys2\usr\bin'
    if (-not (Test-Path -LiteralPath $msys)) {
        $msys = Join-Path $full 'msys\bin'
    }
    foreach ($extra in @($bin, $msys)) {
        if ((Test-Path -LiteralPath $extra) -and ($env:PATH -split ';' -notcontains $extra)) {
            $env:PATH = "$extra;$env:PATH"
        }
    }
    Write-Host "Using MozillaBuild at $full"
}

function Ensure-MozillaBuild {
    $mb = Get-MozillaBuildPath
    if (-not $mb) {
        $mb = Install-MozillaBuild
    }
    Use-MozillaBuild $mb
}

function Get-VsWhere {
    $vswhere = Join-Path ${env:ProgramFiles(x86)} 'Microsoft Visual Studio\Installer\vswhere.exe'
    if (Test-Path -LiteralPath $vswhere) {
        return $vswhere
    }
    return $null
}

function Get-VisualCppTools {
    $vswhere = Get-VsWhere
    if (-not $vswhere) {
        return $null
    }
    $installs = @(
        & $vswhere -products * -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath |
            Where-Object { -not [string]::IsNullOrWhiteSpace($_) }
    )
    $bestTools = $null
    $bestInstall = $null
    $bestVersion = $null
    foreach ($install in $installs) {
        $install = $install.Trim()
        $msvcRoot = Join-Path $install 'VC\Tools\MSVC'
        if (-not (Test-Path -LiteralPath $msvcRoot)) {
            continue
        }
        foreach ($toolset in Get-ChildItem -LiteralPath $msvcRoot -Directory) {
            if (-not (Test-Path -LiteralPath (Join-Path $toolset.FullName 'atlmfc\include'))) {
                continue
            }
            try {
                $version = [version] $toolset.Name
            }
            catch {
                continue
            }
            if ($null -eq $bestVersion -or $version -gt $bestVersion) {
                $bestVersion = $version
                $bestTools = $toolset.FullName
                $bestInstall = $install
            }
        }
    }
    if (-not $bestTools) {
        return $null
    }
    return [pscustomobject]@{
        Tools   = $bestTools
        Install = $bestInstall
        Version = $bestVersion
    }
}

function Install-VisualStudioBuildTools {
    Write-Host "Visual C++ with ATL is missing. Installing Visual Studio 2022 Build Tools."
    $vsArgs = @(
        '--wait',
        '--passive',
        '--norestart',
        '--add', 'Microsoft.VisualStudio.Workload.VCTools',
        '--add', 'Microsoft.VisualStudio.Component.VC.Tools.x86.x64',
        '--add', 'Microsoft.VisualStudio.Component.VC.ATL',
        '--includeRecommended'
    )
    $winget = Get-Command winget -ErrorAction SilentlyContinue
    if ($winget) {
        $code = Invoke-ElevatedProcess -FilePath $winget.Source -ArgumentList @(
            'install',
            '--id', 'Microsoft.VisualStudio.2022.BuildTools',
            '-e',
            '--accept-package-agreements',
            '--accept-source-agreements',
            '--disable-interactivity',
            '--override', ('"' + ($vsArgs -join ' ') + '"')
        )
        if ($code -eq 0 -and (Get-VisualCppTools)) {
            return
        }
        Write-Host "winget Build Tools install did not produce ATL headers; trying the official bootstrapper."
    }

    $setup = New-DownloadPath 'vs_BuildTools.exe'
    Write-Host "Downloading $VsBuildToolsUrl"
    try {
        Get-DownloadFile -Url $VsBuildToolsUrl -OutFile $setup -Signer 'Microsoft Corporation'
        $code = Invoke-ElevatedProcess -FilePath $setup -ArgumentList $vsArgs
    }
    finally {
        Remove-Download $setup
    }
    if ($null -ne $code -and $code -ne 0 -and $code -ne 3010) {
        throw "Visual Studio Build Tools installer exited $code."
    }
    if (-not (Get-VisualCppTools)) {
        throw "Visual Studio Build Tools installed, but no MSVC toolset with ATL headers was found."
    }
}

function Ensure-VisualStudio {
    if (Get-VisualCppTools) {
        return
    }
    Install-VisualStudioBuildTools
}

function Get-RustcPath {
    $cargoBin = Join-Path $env:USERPROFILE '.cargo\bin'
    $exe = Join-Path $cargoBin 'rustc.exe'
    if (Test-Path -LiteralPath $exe) {
        return $exe
    }
    $cmd = Get-Command rustc -ErrorAction SilentlyContinue
    if ($cmd) {
        return $cmd.Source
    }
    return $null
}

function Ensure-Rust {
    $cargoBin = Join-Path $env:USERPROFILE '.cargo\bin'
    if (Test-Path -LiteralPath (Join-Path $cargoBin 'rustc.exe')) {
        if (($env:PATH -split ';') -notcontains $cargoBin) {
            $env:PATH = "$cargoBin;$env:PATH"
        }
        return
    }
    if (Get-Command rustc -ErrorAction SilentlyContinue) {
        return
    }
    Write-Host "Rust is missing. Installing rustup for the current user."
    $setup = New-DownloadPath 'rustup-init.exe'
    try {
        Get-DownloadFile -Url $RustupUrl -OutFile $setup -Sha256Sidecar
        & $setup -y --default-toolchain stable --default-host x86_64-pc-windows-msvc
        if ($LASTEXITCODE -ne 0) {
            throw "rustup-init failed with exit $LASTEXITCODE."
        }
    }
    finally {
        Remove-Download $setup
    }
    if (($env:PATH -split ';') -notcontains $cargoBin) {
        $env:PATH = "$cargoBin;$env:PATH"
    }
    if (-not (Test-Path -LiteralPath (Join-Path $cargoBin 'rustc.exe'))) {
        throw "rustup finished but rustc.exe was not found in $cargoBin."
    }
}

# Builds the response-file wrapper that rust.configure uses for rustc when
# sccache is enabled.
function Compile-RustcWrapper {
    if ([string]::IsNullOrWhiteSpace($env:SKYFOX_SCCACHE)) {
        return
    }
    $src = Join-Path $Root 'build\rustc-wrapper.c'
    $exe = Join-Path $Root 'build\rustc-wrapper.exe'
    $obj = Join-Path $Root 'build\rustc-wrapper.obj'
    $needBuild = -not (Test-Path -LiteralPath $exe)
    if (-not $needBuild) {
        $needBuild = (Get-Item -LiteralPath $src).LastWriteTimeUtc -gt (Get-Item -LiteralPath $exe).LastWriteTimeUtc
    }
    if (-not $needBuild) {
        return
    }
    $vc = Get-VisualCppTools
    if (-not $vc) {
        throw "Visual C++ is required to compile the Rust wrapper."
    }
    $vcvars = Join-Path $vc.Install 'VC\Auxiliary\Build\vcvars64.bat'
    if (-not (Test-Path -LiteralPath $vcvars)) {
        throw "Missing $vcvars"
    }
    Write-Host "Compiling rustc-wrapper.exe"
    $line = "call `"$vcvars`" >nul && cl /nologo /O2 /MT /Fe:`"$exe`" /Fo:`"$obj`" `"$src`""
    $info = New-Object System.Diagnostics.ProcessStartInfo
    $info.FileName = Join-Path $env:SystemRoot 'System32\cmd.exe'
    $info.Arguments = "/d /s /c `"$line`""
    $info.UseShellExecute = $false
    $p = [System.Diagnostics.Process]::Start($info)
    # Wait for cmd only; the compiler can leave a telemetry process running.
    $p.WaitForExit()
    Remove-Item -LiteralPath $obj -Force -ErrorAction SilentlyContinue
    if ($p.ExitCode -ne 0 -or -not (Test-Path -LiteralPath $exe)) {
        throw "Failed to compile $exe"
    }
}

function Set-BuildEnvironment {
    # Trust only this checkout, which may be owned by another account on a
    # shared or network drive.
    $env:GIT_CONFIG_COUNT = '1'
    $env:GIT_CONFIG_KEY_0 = 'safe.directory'
    $env:GIT_CONFIG_VALUE_0 = $Root -replace '\\', '/'
    $env:GIT_ALLOC_LIMIT = '4294967295'
    $env:GIX_ALLOC_BYTES = '4294967295'
    $env:MOZBUILD_STATE_PATH = Join-Path $env:USERPROFILE '.mozbuild'

    # The build system mishandles toolchain paths with spaces, so expose them
    # through space-free junctions.
    $kits = Join-Path ${env:ProgramFiles(x86)} 'Windows Kits\10'
    if (Test-Path -LiteralPath $kits) {
        if ($kits -notmatch ' ') {
            $env:WINDOWSSDKDIR = $kits
        }
        else {
            $sdkLink = Join-Path $env:SystemDrive 'WinKits'
            Set-Junction -Link $sdkLink -Target (Join-Path ${env:ProgramFiles(x86)} 'Windows Kits')
            $kits = Join-Path $sdkLink '10'
            if (-not (Test-Path -LiteralPath (Join-Path $kits 'Include'))) {
                throw "Windows SDK junction is not a SDK: $kits"
            }
            $env:WINDOWSSDKDIR = $kits
        }
        Write-Host "WINDOWSSDKDIR: $($env:WINDOWSSDKDIR)"
    }

    $vc = Get-VisualCppTools
    if (-not $vc) {
        throw "Visual C++ is installed, but no toolset includes the ATL headers Firefox needs."
    }
    $tools = $vc.Tools
    if ($tools -match ' ') {
        $vcLink = Join-Path $env:SystemDrive 'VSBuildTools'
        Set-Junction -Link $vcLink -Target $vc.Install
        $tools = Join-Path $vcLink ("VC\Tools\MSVC\" + (Split-Path -Leaf $vc.Tools))
    }
    if (-not (Test-Path -LiteralPath (Join-Path $tools 'bin'))) {
        throw "Visual C++ tools are not at $tools"
    }
    $env:VC_PATH = $tools
    Write-Host "VC_PATH: $tools"

    $cargoBin = Join-Path $env:USERPROFILE '.cargo\bin'
    if (Test-Path -LiteralPath (Join-Path $cargoBin 'rustc.exe')) {
        $pathParts = $env:PATH -split ';'
        if ($pathParts -notcontains $cargoBin) {
            $env:PATH = "$cargoBin;$env:PATH"
        }
        Write-Host "Rust: $cargoBin"
    }

    $sccache = $null
    foreach ($candidate in @(
            (Get-Command sccache -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Source),
            (Join-Path $cargoBin 'sccache.exe'),
            (Join-Path $env:USERPROFILE '.mozbuild\sccache\sccache.exe')
        )) {
        if ($candidate -and (Test-Path -LiteralPath $candidate)) {
            $sccache = $candidate
            break
        }
    }
    # sccache caches C and C++ only. rust.configure picks the rustc wrapper,
    # so an inherited RUSTC_WRAPPER is cleared.
    Remove-Item Env:RUSTC_WRAPPER -ErrorAction SilentlyContinue
    if ($sccache) {
        $env:SKYFOX_SCCACHE = $sccache
        Write-Host "sccache: $sccache"
    }
    else {
        Remove-Item Env:SKYFOX_SCCACHE -ErrorAction SilentlyContinue
    }
}

function Test-NeedsBootstrap {
    if ($Bootstrap) {
        return $true
    }
    $marker = Join-Path $env:USERPROFILE '.mozbuild\skyfox-bootstrapped'
    if (-not (Test-Path -LiteralPath $marker)) {
        return $true
    }
    return -not (Get-RustcPath)
}

function Write-BootstrapMarker {
    $dir = Join-Path $env:USERPROFILE '.mozbuild'
    New-Item -ItemType Directory -Force -Path $dir | Out-Null
    Set-Content -LiteralPath (Join-Path $dir 'skyfox-bootstrapped') -Value (Get-Date -Format o)
}

function Normalize-TreePath {
    param([string] $Path)
    if ([string]::IsNullOrWhiteSpace($Path)) {
        return ''
    }
    return ($Path -replace '/', '\').TrimEnd('\').ToLowerInvariant()
}

function Clear-StaleObjdir {
    $mozinfo = Join-Path $ObjDir 'mozinfo.json'
    if (-not (Test-Path -LiteralPath $mozinfo)) {
        return
    }
    $cached = $null
    try {
        $cached = (Get-Content -LiteralPath $mozinfo -Raw | ConvertFrom-Json).topsrcdir
    }
    catch {
        return
    }
    $cachedNorm = Normalize-TreePath $cached
    $currentNorm = Normalize-TreePath $Root
    if (-not $cachedNorm -or $cachedNorm -eq $currentNorm) {
        return
    }
    Write-Host "obj-skyfox was configured for $cached; this tree is $Root. Removing the stale object directory."
    Remove-GeneratedTree $ObjDir
}

function Invoke-Mach {
    param([Parameter(ValueFromRemainingArguments = $true)][string[]] $MachArgs)

    $env:MOZCONFIG = $Mozconfig
    $env:MOZ_OBJDIR = $ObjDir
    if ([string]::IsNullOrWhiteSpace($env:MOZILLABUILD) -or -not (Test-MozillaBuildRoot $env:MOZILLABUILD)) {
        throw "MozillaBuild is not ready. The environment setup step should have installed it."
    }
    $env:CHERE_INVOKING = '1'
    if ($MachArgs -notcontains '--no-interactive') {
        $MachArgs = @('--no-interactive') + @($MachArgs)
    }

    Set-Location -LiteralPath $Root
    [Environment]::CurrentDirectory = $Root

    $cmd = "./mach $($MachArgs -join ' ')"
    $shell = Join-Path $env:MOZILLABUILD 'start-shell.bat'
    Write-Host "mach: $cmd"
    & $shell -no-start -defterm -c $cmd
    if ($LASTEXITCODE -ne 0) {
        throw "mach $($MachArgs -join ' ') failed with exit $LASTEXITCODE."
    }
}

function Remove-GeneratedTree {
    param([string] $Path)
    if (-not (Test-Path -LiteralPath $Path)) {
        return
    }
    Write-Host "Removing $Path"
    Remove-Item -LiteralPath $Path -Recurse -Force
}

function Invoke-StampIcon {
    param([string] $Target)
    $iconSrc = Join-Path $Root 'Assets\SkyFox.ico'
    $stamp = Join-Path $Root 'scripts\Stamp-PeIcon.ps1'
    if (-not (Test-Path -LiteralPath $iconSrc) -or -not (Test-Path -LiteralPath $stamp)) {
        return
    }
    if (-not (Test-Path -LiteralPath $Target)) {
        return
    }
    try {
        $global:LASTEXITCODE = 0
        & $stamp -Icon $iconSrc -Target $Target
        if ($LASTEXITCODE -ne 0) {
            Write-Host "Icon stamp skipped for $Target"
        }
    }
    catch {
        Write-Host "Icon stamp skipped for $Target"
    }
}

function Get-SkyFoxVersion {
    $prefFile = Join-Path $Root 'browser\branding\skyfox\pref\firefox-branding.js'
    $match = Select-String -LiteralPath $prefFile -Pattern 'skyfox\.update\.version",\s*"([^"]+)"' | Select-Object -First 1
    if (-not $match) {
        throw "Could not read skyfox.update.version."
    }
    return $match.Matches[0].Groups[1].Value
}

function Get-DistPackages {
    $packages = @()
    $installer = Join-Path $DistRoot 'Installer.exe'
    if (Test-Path -LiteralPath $installer) {
        $packages += Get-Item -LiteralPath $installer
    }
    if (Test-Path -LiteralPath $DistRoot) {
        $packages += @(Get-ChildItem -LiteralPath $DistRoot -File -ErrorAction SilentlyContinue | Where-Object {
            $_.Name -like 'SkyFox-windows-*' -or $_.Name -like 'SkyFox-linux-*' -or $_.Name -like 'SkyFox-macos-*'
        })
    }
    return $packages
}

function Publish-ReleasePackages {
    $version = Get-SkyFoxVersion
    $tag = "v$version"
    $packages = @(Get-DistPackages)
    if ($packages.Count -eq 0) {
        throw "No Dist packages to upload."
    }
    $gh = Get-Command gh -ErrorAction SilentlyContinue
    if (-not $gh) {
        throw "GitHub CLI is required to push Dist packages."
    }
    & gh release view $tag --repo SparksSkywere/skyfox | Out-Null
    if ($LASTEXITCODE -ne 0) {
        throw "GitHub release $tag does not exist. Create it before -Push."
    }
    $files = @($packages | ForEach-Object { $_.FullName })
    & gh release upload $tag @files --repo SparksSkywere/skyfox --clobber
    if ($LASTEXITCODE -ne 0) {
        throw "Could not upload Dist packages to $tag."
    }
    Write-Host "Uploaded $($packages.Count) package(s) to $tag"
}

function Complete-ReleasePackages {
    if ($All) {
        $packages = @(Get-DistPackages)
        $hasLinux = $packages | Where-Object { $_.Name -like 'SkyFox-linux-*' }
        $hasMac = $packages | Where-Object { $_.Name -like 'SkyFox-macos-*' }
        if (-not $hasLinux -or -not $hasMac) {
            Write-Host "Windows package is in Dist. Linux and macOS packages must be built on those systems:"
            Write-Host "  Linux:  ./Build.sh"
            Write-Host "  macOS:  ./Build.sh"
            if ($Push) {
                throw "Dist is missing Linux or macOS packages required by -All -Push."
            }
        }
    }
    if ($Push) {
        Write-Step 'Push'
        Publish-ReleasePackages
    }
}

function Publish-Installer {
    $dest = Join-Path $DistRoot 'Installer.exe'
    $candidates = @()
    $distDir = Join-Path $ObjDir 'dist'
    if (Test-Path -LiteralPath $distDir) {
        $candidates += Get-ChildItem -LiteralPath $distDir -Filter '*.installer.exe' -File -ErrorAction SilentlyContinue
        $sea = Join-Path $distDir 'install\sea'
        if (Test-Path -LiteralPath $sea) {
            $candidates += Get-ChildItem -LiteralPath $sea -Filter '*.installer.exe' -File -ErrorAction SilentlyContinue
        }
    }
    # The newest package wins, so an installer left by an older version is
    # never published.
    $source = $candidates | Sort-Object LastWriteTimeUtc -Descending | Select-Object -First 1
    if (-not $source) {
        throw "Installer output missing. Expected obj-skyfox\dist\*.installer.exe after mach package."
    }

    New-Item -ItemType Directory -Force -Path $DistRoot | Out-Null
    Copy-Item -LiteralPath $source.FullName -Destination $dest -Force
    $archName = Join-Path $DistRoot ("SkyFox-windows-{0}.exe" -f (Get-SkyFoxWindowsArch))
    Copy-Item -LiteralPath $source.FullName -Destination $archName -Force
    Write-Host "Installer: $dest  (from $($source.Name))"
    Write-Host "Windows package: $archName"
}

function Get-SkyFoxWindowsArch {
    $arch = $env:PROCESSOR_ARCHITEW6432
    if ([string]::IsNullOrWhiteSpace($arch)) {
        $arch = $env:PROCESSOR_ARCHITECTURE
    }
    switch -Regex ($arch) {
        'ARM64' { return 'aarch64' }
        'AMD64|IA64|EM64T' { return 'x86_64' }
        default { return $arch.ToLowerInvariant() }
    }
}

Write-Host ""
Write-Host "SkyFox build" -ForegroundColor Cyan
Write-Host "Root: $Root"
Write-Host "Configuration: $Configuration"
Write-Host "MOZCONFIG: build\mozconfig.skyfox"
Write-Host "Dist: Dist\Installer.exe and Dist\SkyFox-windows-<arch>.exe"
Write-Host "User state: $(Join-Path $env:USERPROFILE '.mozbuild')"

if ($SkipBuild) {
    Write-Step 'Installer'
    Publish-Installer
    Complete-ReleasePackages
    return
}

$env:MOZCONFIG = $Mozconfig
$env:MOZ_OBJDIR = $ObjDir

Write-Step 'Environment'
Ensure-MozillaBuild
Ensure-VisualStudio
Ensure-Rust
Set-BuildEnvironment
New-Item -ItemType Directory -Force -Path $DistRoot | Out-Null

if ($Configuration -eq 'Debug') {
    $env:SKYFOX_DEBUG = '1'
}
else {
    Remove-Item Env:SKYFOX_DEBUG -ErrorAction SilentlyContinue
}

if (-not $Clean) {
    Clear-StaleObjdir
}

if ($Clean) {
    Write-Step 'Clean'
    Remove-GeneratedTree $ObjDir
    Get-ChildItem -LiteralPath (Join-Path $Root 'build') -Filter '__pycache__' -Directory -Recurse -ErrorAction SilentlyContinue |
        ForEach-Object { Remove-GeneratedTree $_.FullName }
}

if ($Icons) {
    Write-Step 'Icons'
    if (-not (Test-Path -LiteralPath $IconScript)) {
        throw "Missing $IconScript"
    }
    & $IconScript
    if (-not (Test-Path -LiteralPath $GraphicsScript)) {
        throw "Missing $GraphicsScript"
    }
    & $GraphicsScript
}

if (Test-NeedsBootstrap) {
    Write-Step 'Bootstrap'
    Invoke-Mach bootstrap --application-choice browser --no-agentic-tools
    Write-BootstrapMarker
    # Bootstrap may have installed sccache.
    Set-BuildEnvironment
}

Write-Step 'Build'
$buildArgs = @('build', '-j', "$Jobs")
if ($VerboseBuild) {
    $buildArgs += '-v'
}
Compile-RustcWrapper
& (Join-Path $env:MOZILLABUILD 'python3\python.exe') (Join-Path $Root 'scripts\Build-SkyFoxChangelog.py')
if ($LASTEXITCODE -ne 0) {
    throw "Could not bundle CHANGELOG.md."
}
Invoke-Mach @buildArgs

Write-Step 'Package'
Invoke-StampIcon (Join-Path $Root 'other-licenses\7zstub\firefox\7zSD.Win32.sfx')
Invoke-Mach package
Publish-Installer
Complete-ReleasePackages

Write-Host ""
Write-Host "Installer: $(Join-Path $DistRoot 'Installer.exe')" -ForegroundColor Green
if ($All) {
    Write-Host "Other OS packages: ./Build.sh on Linux and macOS, then copy the Dist files back here."
}
