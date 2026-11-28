/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

#include <windows.h>
#include <winternl.h>
#include <wchar.h>
#include <stdlib.h>

#include "ProcessUtils.h"

// NtSetInformationProcess ProcessNameInformation on Windows 11.
static constexpr ULONG kNtProcessNameInformation = 87;

namespace mozilla {
namespace ipc {

void SetThisProcessName(const char* aName) {
  if (!aName || !*aName) {
    return;
  }

  wchar_t wide[256] = {};
  const int chars = MultiByteToWideChar(CP_UTF8, 0, aName, -1, wide, 256);
  if (chars <= 1) {
    return;
  }

  using SetThreadDescriptionFn = HRESULT(WINAPI*)(HANDLE, PCWSTR);
  static const auto setThreadDescription =
      reinterpret_cast<SetThreadDescriptionFn>(GetProcAddress(
          GetModuleHandleW(L"kernel32.dll"), "SetThreadDescription"));
  if (setThreadDescription) {
    setThreadDescription(GetCurrentThread(), wide);
  }

  const size_t nameBytes = static_cast<size_t>(chars) * sizeof(wchar_t);
  const size_t bytes = sizeof(UNICODE_STRING) + nameBytes;
  auto* mem = static_cast<char*>(calloc(1, bytes));
  if (!mem) {
    return;
  }

  auto* us = reinterpret_cast<UNICODE_STRING*>(mem);
  us->Length = static_cast<USHORT>((chars - 1) * sizeof(wchar_t));
  us->MaximumLength = static_cast<USHORT>(nameBytes);
  us->Buffer = reinterpret_cast<PWSTR>(mem + sizeof(UNICODE_STRING));
  memcpy(us->Buffer, wide, nameBytes);

  using NtSetInformationProcessFn = LONG(WINAPI*)(HANDLE, ULONG, PVOID, ULONG);
  static const auto ntSetInformationProcess =
      reinterpret_cast<NtSetInformationProcessFn>(GetProcAddress(
          GetModuleHandleW(L"ntdll.dll"), "NtSetInformationProcess"));
  if (ntSetInformationProcess) {
    ntSetInformationProcess(GetCurrentProcess(), kNtProcessNameInformation, mem,
                            static_cast<ULONG>(bytes));
  }

  free(mem);
}

}  // namespace ipc
}  // namespace mozilla
