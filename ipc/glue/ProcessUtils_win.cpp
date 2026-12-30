/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

#include <windows.h>
#include <winternl.h>
#include <stddef.h>

#include "ProcessUtils.h"

// NtSetInformationProcess ProcessNameInformation on Windows 11.
static constexpr ULONG kNtProcessNameInformation = 87;

namespace mozilla {
namespace ipc {

// Names SkyFox child processes so Windows tools can tell them apart.
void SetThisProcessName(const char* aName) {
  if (!aName || !*aName) {
    return;
  }

  struct ProcessName {
    UNICODE_STRING name;
    wchar_t buffer[256];
  };
  ProcessName info = {};

  const int chars = MultiByteToWideChar(CP_UTF8, 0, aName, -1, info.buffer,
                                        ARRAYSIZE(info.buffer));
  if (chars <= 1) {
    return;
  }

  using SetThreadDescriptionFn = HRESULT(WINAPI*)(HANDLE, PCWSTR);
  static const auto setThreadDescription =
      reinterpret_cast<SetThreadDescriptionFn>(GetProcAddress(
          GetModuleHandleW(L"kernel32.dll"), "SetThreadDescription"));
  if (setThreadDescription) {
    setThreadDescription(GetCurrentThread(), info.buffer);
  }

  info.name.Length = static_cast<USHORT>((chars - 1) * sizeof(wchar_t));
  info.name.MaximumLength = static_cast<USHORT>(chars * sizeof(wchar_t));
  info.name.Buffer = info.buffer;

  using NtSetInformationProcessFn = LONG(WINAPI*)(HANDLE, ULONG, PVOID, ULONG);
  static const auto ntSetInformationProcess =
      reinterpret_cast<NtSetInformationProcessFn>(GetProcAddress(
          GetModuleHandleW(L"ntdll.dll"), "NtSetInformationProcess"));
  if (ntSetInformationProcess) {
    ntSetInformationProcess(GetCurrentProcess(), kNtProcessNameInformation,
                            &info,
                            static_cast<ULONG>(offsetof(ProcessName, buffer) +
                                               info.name.MaximumLength));
  }
}

}  // namespace ipc
}  // namespace mozilla
