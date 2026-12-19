"""Validate the Bidayah App Store profile and create safe export/signing metadata."""

import datetime
import os
import pathlib
import plistlib
import re
import shutil
import sys

BUNDLE_ID = "com.alqari.bidayah"


def export_options(profile, team_id):
    if profile.get("TeamIdentifier") != [team_id]:
        raise ValueError("Provisioning profile must belong to BIDAYAH_IOS_TEAM_ID")
    entitlements = profile["Entitlements"]
    prefix = profile["ApplicationIdentifierPrefix"][0]
    if entitlements.get("application-identifier") != f"{prefix}.{BUNDLE_ID}":
        raise ValueError(f"Provisioning profile must be exclusively for {BUNDLE_ID}")
    if entitlements.get("get-task-allow") or profile.get("ProvisionedDevices") or profile.get("ProvisionsAllDevices"):
        raise ValueError("An App Store distribution profile is required")
    expiration = profile["ExpirationDate"].replace(tzinfo=datetime.timezone.utc)
    if expiration <= datetime.datetime.now(datetime.timezone.utc):
        raise ValueError("Provisioning profile has expired")
    if not re.fullmatch(r"[A-Fa-f0-9-]{36}", profile["UUID"]):
        raise ValueError("Invalid provisioning profile UUID")
    name = profile["Name"]
    if not name or "\n" in name or "\r" in name:
        raise ValueError("Invalid provisioning profile name")
    return {
        "method": "app-store-connect",
        "destination": "export",
        "teamID": team_id,
        "signingStyle": "manual",
        "signingCertificate": "Apple Distribution",
        "manageAppVersionAndBuildNumber": False,
        "provisioningProfiles": {BUNDLE_ID: name},
    }


if __name__ == "__main__":
    profile_path = pathlib.Path(sys.argv[1])
    profile = plistlib.loads(profile_path.read_bytes())
    options = export_options(profile, os.environ["BIDAYAH_IOS_TEAM_ID"])
    pathlib.Path(sys.argv[2]).write_bytes(plistlib.dumps(options))
    with open(os.environ["GITHUB_ENV"], "a", encoding="utf-8") as environment:
        environment.write(f"BIDAYAH_PROFILE_NAME={profile['Name']}\nBIDAYAH_PROFILE_UUID={profile['UUID']}\n")
    # Xcode 16+ uses Developer/Xcode; also install in the legacy discovery path.
    for location in ["Library/Developer/Xcode/UserData/Provisioning Profiles", "Library/MobileDevice/Provisioning Profiles"]:
        destination = pathlib.Path.home() / location
        destination.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(profile_path.with_suffix(".mobileprovision"), destination / f"{profile['UUID']}.mobileprovision")
