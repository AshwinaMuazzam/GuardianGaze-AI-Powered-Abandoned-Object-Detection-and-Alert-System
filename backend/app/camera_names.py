"""
Best-effort webcam names for OpenCV device indexes.

Order of preference:
1. DirectShow device list via the optional `pygrabber` package (Windows). This is the
   same enumeration OpenCV's CAP_DSHOW uses, so names map to indexes exactly.
2. Windows PnP camera list via PowerShell — only used when exactly one camera is
   detected and Windows reports exactly one, because PnP order is not index order.
3. None: the caller falls back to a neutral label such as "Camera 01 (index 0)".

We never invent a device name.
"""

from __future__ import annotations

import logging
import subprocess
import sys

log = logging.getLogger("guardiangaze.cameras")


def _directshow_names() -> list[str] | None:
    if sys.platform != "win32":
        return None
    try:
        from pygrabber.dshow_graph import FilterGraph  # type: ignore[import-not-found]
    except ImportError:
        return None
    try:
        return [str(name) for name in FilterGraph().get_input_devices()]
    except Exception as exc:  # COM errors etc.
        log.warning("pygrabber could not list DirectShow devices: %s", exc)
        return None


def _windows_pnp_names() -> list[str]:
    if sys.platform != "win32":
        return []
    command = (
        "Get-CimInstance Win32_PnPEntity -Filter \"PNPClass='Camera' OR PNPClass='Image'\" "
        "| Where-Object { $_.Status -eq 'OK' } | ForEach-Object { $_.Name }"
    )
    try:
        out = subprocess.run(
            ["powershell", "-NoProfile", "-NonInteractive", "-Command", command],
            capture_output=True,
            text=True,
            timeout=10,
            creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
        )
    except (OSError, subprocess.SubprocessError) as exc:
        log.warning("Could not query Windows camera names: %s", exc)
        return []
    return [line.strip() for line in out.stdout.splitlines() if line.strip()]


def resolve_device_names(indexes: list[int]) -> dict[int, tuple[str, str]]:
    """Map OpenCV index -> (device name, source) for the indexes we can name reliably."""
    names: dict[int, tuple[str, str]] = {}
    if not indexes:
        return names

    dshow = _directshow_names()
    if dshow is not None:
        for index in indexes:
            if index < len(dshow):
                names[index] = (dshow[index], "directshow")
        return names

    pnp = _windows_pnp_names()
    if len(indexes) == 1 and len(pnp) == 1:
        names[indexes[0]] = (pnp[0], "windows-pnp")
    return names
