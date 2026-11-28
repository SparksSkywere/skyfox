#Requires -Version 5.1
<#
.SYNOPSIS
    Builds SkyFox and writes Dist\Installer.exe.

    On any Windows machine this script installs missing pieces of the
    Firefox build environment (MozillaBuild, Visual C++, Rust) into
    per-machine or per-user locations. Nothing is hardcoded to one PC.

.PARAMETER Configuration
    Release (default) or Debug.

.PARAMETER Bootstrap
    Force mach bootstrap even if this user already has toolchains.

.PARAMETER Package
    Ignored. Packaging always runs after a compile.

.PARAMETER Installer
    Ignored. Dist\Installer.exe is always produced after a compile.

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

.EXAMPLE
    .\Build.ps1
.EXAMPLE
    .\Build.ps1 -Configuration Debug -Bootstrap
.EXAMPLE
    .\Build.ps1 -Clean -Icons
#>
[CmdletBinding()]
param(
    [ValidateSet('Release', 'Debug')]
    [string] $Configuration = 'Release',

    [switch] $Bootstrap,
    [switch] $Package,
    [switch] $Installer,
    [switch] $Icons,
    [switch] $Clean,
    [switch] $SkipBuild,
    [switch] $VerboseBuild,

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
# NSS gyp and other build steps start cmd in the source tree.
New-Item -Path 'HKCU:\Software\Microsoft\Command Processor' -Force | Out-Null
Set-ItemProperty -Path 'HKCU:\Software\Microsoft\Command Processor' -Name DisableUNCCheck -Type DWord -Value 1

$Mozconfig = 'build\mozconfig.skyfox'
$ObjDir = 'obj-skyfox'
$DistRoot = 'Dist'
$MachPs1 = 'mach.ps1'
$IconScript = 'scripts\New-SkyFoxIcons.ps1'
$MozillaBuildUrl = 'https://ftp.mozilla.org/pub/mozilla/libraries/win32/MozillaBuildSetup-Latest.exe'
$VsBuildToolsUrl = 'https://aka.ms/vs/17/release/vs_BuildTools.exe'
$RustupUrl = 'https://static.rust-lang.org/rustup/dist/x86_64-pc-windows-msvc/rustup-init.exe'

if (-not (Test-Path -LiteralPath $Mozconfig)) {
    throw "Missing $Mozconfig"
}
if (-not (Test-Path -LiteralPath $MachPs1)) {
    throw "Missing $MachPs1"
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

function Get-DownloadFile {
    param(
        [string] $Url,
        [string] $OutFile,
        [int] $MinBytes = 200KB
    )
    $prev = $ProgressPreference
    $ProgressPreference = 'SilentlyContinue'
    try {
        Invoke-WebRequest -Uri $Url -OutFile $OutFile -UseBasicParsing
    }
    finally {
        $ProgressPreference = $prev
    }
    if (-not (Test-Path -LiteralPath $OutFile) -or (Get-Item -LiteralPath $OutFile).Length -lt $MinBytes) {
        throw "Download failed or was too small: $Url"
    }
}

function Invoke-ElevatedProcess {
    param(
        [string] $FilePath,
        [string[]] $ArgumentList
    )
    $arg = if ($ArgumentList -and $ArgumentList.Count) { $ArgumentList } else { @() }
    if (Test-IsAdmin) {
        $p = Start-Process -FilePath $FilePath -ArgumentList $arg -Wait -PassThru
        return $p.ExitCode
    }
    $p = Start-Process -FilePath $FilePath -ArgumentList $arg -Verb RunAs -Wait -PassThru
    return $p.ExitCode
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
    $setup = Join-Path $env:TEMP 'MozillaBuildSetup.exe'
    Write-Host "MozillaBuild is missing. Downloading $MozillaBuildUrl"
    Get-DownloadFile -Url $MozillaBuildUrl -OutFile $setup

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
    throw "MozillaBuild could not be installed. Allow the installer to run, or set MOZILLABUILD to an existing copy."
}

function Use-MozillaBuild {
    param([string] $Path)
    $full = [IO.Path]::GetFullPath($Path)
    if (-not (Test-NoSpacePath $full)) {
        throw "MozillaBuild is at '$full', which contains a space. Move it to a path without spaces."
    }
    $env:MOZILLABUILD = $full
    $env:MACH_PS1_USE_MOZILLABUILD = '1'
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
    $args = @(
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
            '--override', ($args -join ' ')
        )
        if ($code -eq 0 -and (Get-VisualCppTools)) {
            return
        }
        Write-Host "winget Build Tools install did not produce ATL headers; trying the official bootstrapper."
    }

    $setup = Join-Path $env:TEMP 'vs_BuildTools.exe'
    Write-Host "Downloading $VsBuildToolsUrl"
    Get-DownloadFile -Url $VsBuildToolsUrl -OutFile $setup
    $code = Invoke-ElevatedProcess -FilePath $setup -ArgumentList $args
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
    $setup = Join-Path $env:TEMP 'rustup-init.exe'
    Get-DownloadFile -Url $RustupUrl -OutFile $setup
    & $setup -y --default-toolchain stable --default-host x86_64-pc-windows-msvc
    if ($null -ne $LASTEXITCODE -and $LASTEXITCODE -ne 0) {
        throw "rustup-init failed with exit $LASTEXITCODE."
    }
    if (($env:PATH -split ';') -notcontains $cargoBin) {
        $env:PATH = "$cargoBin;$env:PATH"
    }
    if (-not (Test-Path -LiteralPath (Join-Path $cargoBin 'rustc.exe'))) {
        throw "rustup finished but rustc.exe was not found in $cargoBin."
    }
}

function Set-BuildEnvironment {
    $env:GIT_CONFIG_COUNT = '1'
    $env:GIT_CONFIG_KEY_0 = 'safe.directory'
    $env:GIT_CONFIG_VALUE_0 = '*'
    $env:MOZBUILD_STATE_PATH = Join-Path $env:USERPROFILE '.mozbuild'

    $kits = Join-Path ${env:ProgramFiles(x86)} 'Windows Kits\10'
    if (Test-Path -LiteralPath $kits) {
        if ($kits -notmatch ' ') {
            $env:WINDOWSSDKDIR = $kits
        }
        else {
            $sdkLink = Join-Path $env:SystemDrive 'WinKits'
            $sdkTarget = Join-Path ${env:ProgramFiles(x86)} 'Windows Kits'
            if (-not (Test-Path -LiteralPath $sdkLink)) {
                $code = Invoke-ElevatedProcess -FilePath 'cmd.exe' -ArgumentList @('/c', "mklink /J `"$sdkLink`" `"$sdkTarget`"")
                if ($code -ne 0) {
                    throw "Windows SDK path has spaces and no 8.3 name. Junction $sdkLink -> $sdkTarget failed."
                }
            }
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
    $bestInstall = $vc.Install
    $bestVersion = $vc.Version
    if ($tools -match ' ') {
        $vcLink = Join-Path $env:SystemDrive 'VSBuildTools'
        $existing = Get-Item -LiteralPath $vcLink -ErrorAction SilentlyContinue
        $targetOk = $existing -and $existing.LinkType -eq 'Junction' -and @($existing.Target) -contains $bestInstall
        if ($existing -and -not $targetOk) {
            $code = Invoke-ElevatedProcess -FilePath 'cmd.exe' -ArgumentList @('/c', "rmdir `"$vcLink`"")
            if ($code -ne 0) {
                throw "Could not replace the Visual C++ junction at $vcLink"
            }
            $existing = $null
        }
        if (-not $existing) {
            $code = Invoke-ElevatedProcess -FilePath 'cmd.exe' -ArgumentList @('/c', "mklink /J `"$vcLink`" `"$bestInstall`"")
            if ($code -ne 0) {
                throw "Visual C++ path has spaces and no 8.3 name. Junction $vcLink -> $bestInstall failed."
            }
        }
        $tools = Join-Path $vcLink ("VC\Tools\MSVC\" + $bestVersion.ToString())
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
    if ($sccache) {
        $env:SKYFOX_SCCACHE = $sccache
        $env:RUSTC_WRAPPER = $sccache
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
    $env:MACH_PS1_USE_MOZILLABUILD = '1'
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
    if ($null -ne $LASTEXITCODE -and $LASTEXITCODE -ne 0) {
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
        & $stamp -Icon $iconSrc -Target $Target
        if ($null -ne $LASTEXITCODE -and $LASTEXITCODE -ne 0) {
            Write-Host "Icon stamp skipped for $Target"
        }
    }
    catch {
        Write-Host "Icon stamp skipped for $Target"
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
    $setup = Join-Path $ObjDir 'browser\installer\windows\instgen\setup.exe'
    if (Test-Path -LiteralPath $setup) {
        $candidates += Get-Item -LiteralPath $setup
    }

    $source = $candidates | Sort-Object Length -Descending | Select-Object -First 1
    if (-not $source) {
        throw "Installer output missing. Expected obj-skyfox\dist\*.installer.exe after mach package."
    }

    New-Item -ItemType Directory -Force -Path $DistRoot | Out-Null
    Copy-Item -LiteralPath $source.FullName -Destination $dest -Force
    Write-Host "Installer: $dest  (from $($source.Name))"
}

Write-Host ""
Write-Host "SkyFox build" -ForegroundColor Cyan
Write-Host "Root: $Root"
Write-Host "Configuration: $Configuration"
Write-Host "MOZCONFIG: build\mozconfig.skyfox"
Write-Host "Dist: Dist\Installer.exe"
Write-Host "User state: $(Join-Path $env:USERPROFILE '.mozbuild')"

$env:MOZCONFIG = $Mozconfig
$env:MOZ_OBJDIR = $ObjDir
$env:MOZBUILD_STATE_PATH = Join-Path $env:USERPROFILE '.mozbuild'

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
    Remove-GeneratedTree (Join-Path $Root '.gradle')
    Get-ChildItem -LiteralPath (Join-Path $Root 'build') -Filter '__pycache__' -Directory -Recurse -ErrorAction SilentlyContinue |
        ForEach-Object { Remove-GeneratedTree $_.FullName }
}

if ($Icons) {
    Write-Step 'Icons'
    if (-not (Test-Path -LiteralPath $IconScript)) {
        throw "Missing $IconScript"
    }
    & $IconScript
}

if (Test-NeedsBootstrap) {
    Write-Step 'Bootstrap'
    Invoke-Mach bootstrap --application-choice browser --no-agentic-tools
    Write-BootstrapMarker
}

if (-not $SkipBuild) {
    Write-Step 'Build'
    $buildArgs = @('build')
    if ($VerboseBuild) {
        $buildArgs += '-v'
    }
    if ($Jobs -gt 0) {
        $buildArgs += @('-j', "$Jobs")
    }
    Invoke-Mach @buildArgs

    Write-Step 'Package'
    Invoke-StampIcon (Join-Path $Root 'other-licenses\7zstub\firefox\7zSD.Win32.sfx')
    Invoke-Mach package
    Publish-Installer
}
else {
    Write-Host "SkipBuild: publishing existing $ObjDir" -ForegroundColor Yellow
}

if ($SkipBuild) {
    Write-Step 'Installer'
    Publish-Installer
}

Write-Host ""
$installerPath = Join-Path $DistRoot 'Installer.exe'
if (Test-Path -LiteralPath $installerPath) {
    Write-Host "Installer: $installerPath" -ForegroundColor Green
}
else {
    Write-Host "Installer was not written to $installerPath" -ForegroundColor Yellow
}
