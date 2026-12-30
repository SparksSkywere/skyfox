/* SkyFox: runs rustc with its arguments in a response file, so long cargo
 * command lines stay under the Windows command-line length limit. */
#define WIN32_LEAN_AND_MEAN
#include <windows.h>
#include <stdio.h>
#include <stdlib.h>

static int write_rsp_arg(FILE *fp, const wchar_t *arg) {
  int needed = WideCharToMultiByte(CP_UTF8, 0, arg, -1, NULL, 0, NULL, NULL);
  char *utf8;
  int ok;
  if (needed <= 0) {
    return 0;
  }
  utf8 = (char *)malloc((size_t)needed);
  if (!utf8) {
    return 0;
  }
  ok = WideCharToMultiByte(CP_UTF8, 0, arg, -1, utf8, needed, NULL, NULL) &&
       fputs(utf8, fp) >= 0 && fputc('\n', fp) != EOF;
  free(utf8);
  return ok;
}

int wmain(int argc, wchar_t **argv) {
  wchar_t rsp_path[MAX_PATH];
  wchar_t temp_dir[MAX_PATH];
  wchar_t cmdline[MAX_PATH * 4];
  const size_t cmdline_len = sizeof(cmdline) / sizeof(cmdline[0]);
  FILE *fp = NULL;
  STARTUPINFOW si;
  PROCESS_INFORMATION pi;
  DWORD exit_code = 1;
  DWORD temp_len;
  int written;
  int i;
  int pass_through;

  if (argc < 2) {
    fwprintf(stderr, L"rustc-wrapper: missing rustc command\n");
    return 1;
  }

  pass_through = argc == 3 && argv[2][0] == L'@';

  if (pass_through) {
    written = _snwprintf(cmdline, cmdline_len, L"\"%s\" \"%s\"", argv[1],
                         argv[2]);
  } else {
    temp_len = GetTempPathW(MAX_PATH, temp_dir);
    if (!temp_len || temp_len >= MAX_PATH ||
        !GetTempFileNameW(temp_dir, L"rsw", 0, rsp_path)) {
      fwprintf(stderr, L"rustc-wrapper: could not create response file\n");
      return 1;
    }
    if (_wfopen_s(&fp, rsp_path, L"wb") || !fp) {
      fwprintf(stderr, L"rustc-wrapper: could not write response file\n");
      DeleteFileW(rsp_path);
      return 1;
    }
    for (i = 2; i < argc; i++) {
      if (!write_rsp_arg(fp, argv[i])) {
        fwprintf(stderr, L"rustc-wrapper: could not write argument %d\n", i);
        fclose(fp);
        DeleteFileW(rsp_path);
        return 1;
      }
    }
    if (fclose(fp)) {
      DeleteFileW(rsp_path);
      return 1;
    }
    written = _snwprintf(cmdline, cmdline_len, L"\"%s\" \"@%s\"", argv[1],
                         rsp_path);
  }

  if (written < 0 || (size_t)written >= cmdline_len) {
    fwprintf(stderr, L"rustc-wrapper: command line too long\n");
    if (!pass_through) {
      DeleteFileW(rsp_path);
    }
    return 1;
  }

  ZeroMemory(&si, sizeof(si));
  si.cb = sizeof(si);
  ZeroMemory(&pi, sizeof(pi));
  if (!CreateProcessW(NULL, cmdline, NULL, NULL, TRUE, 0, NULL, NULL, &si,
                      &pi)) {
    fwprintf(stderr, L"rustc-wrapper: failed to start rustc (%lu)\n",
             GetLastError());
    if (!pass_through) {
      DeleteFileW(rsp_path);
    }
    return 1;
  }

  WaitForSingleObject(pi.hProcess, INFINITE);
  GetExitCodeProcess(pi.hProcess, &exit_code);
  CloseHandle(pi.hThread);
  CloseHandle(pi.hProcess);
  if (!pass_through) {
    DeleteFileW(rsp_path);
  }
  return (int)exit_code;
}
