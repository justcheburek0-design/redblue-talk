#!/usr/bin/env python3
"""Destructively verify systemd recovery for redblue-dev.service."""

import html
import os
import signal
import subprocess
import time
import urllib.request

SERVICE = os.environ.get("REDBLUE_DEV_SERVICE", "redblue-dev.service")
URL = os.environ.get("REDBLUE_DEV_URL", "https://just.m-br.ru/redblue-dev/")
TIMEOUT_SECONDS = int(os.environ.get("REDBLUE_RECOVERY_TIMEOUT", "45"))


def property_value(name: str) -> str:
    return subprocess.check_output(
        ["systemctl", "show", SERVICE, "-p", name, "--value"], text=True
    ).strip()


def deployment_is_healthy() -> tuple[bool, str]:
    try:
        with urllib.request.urlopen(URL, timeout=15) as response:
            body = html.unescape(response.read().decode("utf-8", "replace"))
        healthy = (
            response.status == 200
            and "/redblue-dev/_next/" in body
            and "<title>RED & BLUE Talk</title>" in body
        )
        return healthy, f"status={response.status} bytes={len(body)}"
    except Exception as error:  # Verification reports the last transient failure.
        return False, repr(error)


old_pid = int(property_value("MainPID") or 0)
if old_pid <= 0 or property_value("ActiveState") != "active":
    raise SystemExit(f"{SERVICE} is not active or has no MainPID")

os.kill(old_pid, signal.SIGKILL)
deadline = time.monotonic() + TIMEOUT_SECONDS
last_result = "service has not restarted"
while time.monotonic() < deadline:
    time.sleep(1)
    new_pid = int(property_value("MainPID") or 0)
    if new_pid <= 0 or new_pid == old_pid or property_value("ActiveState") != "active":
        continue
    healthy, last_result = deployment_is_healthy()
    if healthy:
        print(
            f"recovered old_pid={old_pid} new_pid={new_pid} "
            f"state={property_value('ActiveState')}/{property_value('SubState')} "
            f"restarts={property_value('NRestarts')} {last_result}"
        )
        break
else:
    raise SystemExit(f"{SERVICE} did not recover within {TIMEOUT_SECONDS}s: {last_result}")
