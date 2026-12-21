"""Capture actual Capacitor home screens on CI-owned iPhone/iPad simulators."""

import json
import os
import pathlib
import re
import subprocess
import sys
import time


def simctl(*arguments, capture=False):
    print("simctl", *arguments, flush=True)
    return subprocess.run(
        ["xcrun", "simctl", *arguments],
        check=True, text=True, capture_output=capture, timeout=300,
    )


def main(app, destination):
    destination.mkdir(parents=True, exist_ok=True)
    available = json.loads(simctl("list", "devices", "available", "--json", capture=True).stdout)["devices"]
    devices = [
        (runtime, device) for runtime, entries in available.items()
        if ".iOS-" in runtime
        for device in entries if device.get("isAvailable")
    ]
    devices.sort(key=lambda item: tuple(map(int, re.findall(r"\d+", item[0]))), reverse=True)
    captures = []
    for form, matches in [
        ("iphone", lambda name: name.startswith("iPhone") and "Pro Max" in name),
        ("ipad", lambda name: name.startswith("iPad") and "13-inch" in name),
    ]:
        candidate = next((entry for entry in devices if matches(entry[1]["name"])), None)
        if candidate is None:
            raise RuntimeError(f"No available {form} simulator; native capture was not produced")
        runtime, device = candidate
        identifier = device["udid"]
        started = device["state"] != "Booted"
        try:
            if started:
                simctl("boot", identifier)
            simctl("bootstatus", identifier, "-b")
            simctl("ui", identifier, "appearance", "light")
            simctl("install", identifier, str(app))
            launched = simctl("launch", identifier, "com.alqari.bidayah", capture=True).stdout
            print(launched, flush=True)
            process = re.search(r":\s*(\d+)\s*$", launched)
            if process is None:
                raise RuntimeError(f"Simulator did not report an app process: {launched}")
            time.sleep(8)
            os.kill(int(process[1]), 0)
            filename = f"{form}-native-home.png"
            simctl("io", identifier, "screenshot", str(destination / filename))
            captures.append({"file": filename, "device": device["name"], "runtime": runtime,
                             "capture": "Actual Capacitor app in Apple iOS Simulator; not a physical device"})
        finally:
            if started:
                simctl("shutdown", identifier)
    (destination / "capture-details.json").write_text(json.dumps(captures, indent=2) + "\n")


if __name__ == "__main__":
    main(pathlib.Path(sys.argv[1]).resolve(strict=True), pathlib.Path(sys.argv[2]))
