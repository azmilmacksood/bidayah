import copy
import datetime
import importlib.util
import os
import pathlib
import plistlib
import re
import subprocess
import tempfile
import textwrap
import unittest

spec = importlib.util.spec_from_file_location("ios_signing", pathlib.Path(__file__).with_name("ios-signing.py"))
signing = importlib.util.module_from_spec(spec)
spec.loader.exec_module(signing)


class SigningProfileTests(unittest.TestCase):
    def test_workflow_rejects_old_device_or_simulator_sdk(self):
        workflow = pathlib.Path(__file__).resolve().parents[1] / ".github/workflows/build-bidayah-ios.yml"
        source = workflow.read_text(encoding="utf-8")
        self.assertIn("runs-on: xcode-27", source)
        match = re.search(
            r"(?ms)^      - name: Select Xcode 27.2 and verify iOS SDKs\n"
            r"        run: \|\n((?:          [^\n]*\n|\n)+)", source,
        )
        self.assertIsNotNone(match)
        script = textwrap.dedent(match.group(1))
        for device, simulator, success in [
            ("27.2", "27.2", True), ("26.2", "27.2", False), ("27.2", "26.2", False),
            ("", "27.2", False), ("27.2", "unknown", False),
        ]:
            with self.subTest(device=device, simulator=simulator), tempfile.TemporaryDirectory() as directory:
                pathlib.Path(directory, "Xcode_27.2.app").mkdir()
                mocks = """
                    sudo() { return 0; }
                    xcodebuild() { printf 'Xcode 27.2\\nBuild version 27B52\\n'; }
                    xcrun() {
                      if [ "$2" = iphoneos ]; then echo "$DEVICE_SDK"; else echo "$SIMULATOR_SDK"; fi
                    }
                """
                env = {**os.environ, "DEVICE_SDK": device, "SIMULATOR_SDK": simulator,
                       "GITHUB_STEP_SUMMARY": "summary.txt"}
                result = subprocess.run(
                    ["bash", "-e", "-o", "pipefail", "-c", textwrap.dedent(mocks) + script.replace("/Applications/", "./")],
                    cwd=directory, env=env, text=True, capture_output=True,
                )
                self.assertEqual(result.returncode == 0, success, result.stdout + result.stderr)
                if success:
                    self.assertIn("iphoneos SDK: 27.2", pathlib.Path(directory, "summary.txt").read_text())
                else:
                    self.assertIn("SDK 27 or newer is required", result.stdout)

    def test_workflow_verifies_sdk_and_scene_in_compiled_app(self):
        workflow = pathlib.Path(__file__).resolve().parents[1] / ".github/workflows/build-bidayah-ios.yml"
        match = re.search(
            r"(?ms)^          python3 <<'PY'\n(.*?)^          PY$", workflow.read_text(encoding="utf-8"),
        )
        self.assertIsNotNone(match)
        script = textwrap.dedent(match.group(1))
        scene_manifest = {
            "UIApplicationSupportsMultipleScenes": False,
            "UISceneConfigurations": {"UIWindowSceneSessionRoleApplication": [{
                "UISceneConfigurationName": "Default Configuration",
                "UISceneDelegateClassName": "App.SceneDelegate",
            }]},
        }
        wrong_delegate = copy.deepcopy(scene_manifest)
        wrong_delegate["UISceneConfigurations"]["UIWindowSceneSessionRoleApplication"][0]["UISceneDelegateClassName"] = "App.MissingDelegate"
        sdk_error = "Built app must use iOS SDK 27 or newer"
        for sdk, patch, error in [
            ("iphoneos27.2", {}, None), ("iphonesimulator27.2", {}, None),
            ("iphoneos26.2", {}, sdk_error), ("iphonesimulator26.2", {}, sdk_error), ("", {}, sdk_error),
            ("iphoneos27.2", {"UIApplicationSceneManifest": None}, "Missing scene-based startup"),
            ("iphoneos27.2", {"UIApplicationSceneManifest": wrong_delegate}, "Missing scene-based startup"),
            ("iphoneos27.2", {"UIMainStoryboardFile": "Main"}, "Do not create a second bridge"),
        ]:
            with self.subTest(sdk=sdk, patch=patch), tempfile.TemporaryDirectory() as directory:
                app = pathlib.Path(directory, "App.app")
                app.mkdir()
                (app / "LaunchScreen.storyboardc").mkdir()
                info = {
                    "CFBundleIdentifier": "com.alqari.bidayah", "CFBundleDisplayName": "Bidayah",
                    "DTSDKName": sdk, "UILaunchStoryboardName": "LaunchScreen",
                    "UIApplicationSceneManifest": scene_manifest,
                }
                for key, value in patch.items():
                    if value is None:
                        info.pop(key)
                    else:
                        info[key] = value
                (app / "Info.plist").write_bytes(plistlib.dumps(info))
                pathlib.Path(directory, "native-build").mkdir()
                pathlib.Path(directory, "native-build", "compiled-assets.json").write_text(
                    '[{"Name":"Splash"},{"Name":"AppIcon"}]', encoding="utf-8",
                )
                result = subprocess.run(
                    [os.sys.executable, "-c", script], cwd=directory,
                    env={**os.environ, "BIDAYAH_BUILT_APP": str(app)}, text=True, capture_output=True,
                )
                self.assertEqual(result.returncode == 0, error is None, result.stdout + result.stderr)
                if error:
                    self.assertIn(error, result.stderr)

    def test_workflow_shell_blocks_parse(self):
        workflow = pathlib.Path(__file__).resolve().parents[1] / ".github/workflows/build-bidayah-ios.yml"
        scripts = re.findall(r"(?m)^        run: \|\n((?:          [^\n]*\n|\n)+)", workflow.read_text(encoding="utf-8"))
        self.assertTrue(scripts, "No workflow shell blocks were checked")
        for index, script in enumerate(scripts):
            with self.subTest(block=index + 1):
                result = subprocess.run(["bash", "-n"], input=textwrap.dedent(script), text=True, capture_output=True)
                self.assertEqual(result.returncode, 0, result.stderr)

    def test_workflow_reports_actual_apple_upload_status(self):
        workflow = pathlib.Path(__file__).resolve().parents[1] / ".github/workflows/build-bidayah-ios.yml"
        match = re.search(
            r"(?ms)^      - name: Report build and Apple upload status\n.*?^        run: \|\n((?:          [^\n]*\n|\n)+)",
            workflow.read_text(encoding="utf-8"),
        )
        self.assertIsNotNone(match)
        script = textwrap.dedent(match.group(1))
        for release, ipa, apple, expected in [
            ("false", "skipped", "skipped", "Simulator build only"),
            ("true", "success", "success", "Apple upload succeeded"),
            ("true", "success", "failure", "Apple upload failed"),
            ("true", "success", "skipped", "No build was sent to Apple"),
            ("true", "skipped", "skipped", "No signed IPA or Apple upload was confirmed"),
        ]:
            with self.subTest(release=release, ipa=ipa, apple=apple), tempfile.TemporaryDirectory() as directory:
                env = {**os.environ, "RELEASE_BUILD": release, "IPA_RESULT": ipa, "APPLE_RESULT": apple,
                       "GITHUB_STEP_SUMMARY": "summary.txt"}
                result = subprocess.run(
                    ["bash", "-c", script], cwd=directory, env=env, text=True, capture_output=True,
                )
                self.assertEqual(result.returncode, 0, result.stderr)
                self.assertIn(expected, pathlib.Path(directory, "summary.txt").read_text(encoding="utf-8"))

    def setUp(self):
        self.profile = {
            "TeamIdentifier": ["BIDAYAH123"],
            "ApplicationIdentifierPrefix": ["BIDAYAH123"],
            "Entitlements": {"application-identifier": "BIDAYAH123.com.alqari.bidayah", "get-task-allow": False},
            "ExpirationDate": datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(days=30),
            "UUID": "12345678-1234-1234-1234-123456789abc",
            "Name": "Bidayah & Al-Qari App Store",
        }

    def test_creates_explicit_app_store_export(self):
        options = signing.export_options(self.profile, "BIDAYAH123")
        self.assertEqual(options["provisioningProfiles"], {"com.alqari.bidayah": self.profile["Name"]})
        self.assertEqual(options["method"], "app-store-connect")
        self.assertFalse(options["manageAppVersionAndBuildNumber"])

    def test_rejects_mushaf_wildcard_or_wrong_team(self):
        for key, value in [
            ("Entitlements", {"application-identifier": "BIDAYAH123.com.alqari.quran"}),
            ("Entitlements", {"application-identifier": "BIDAYAH123.*"}),
            ("TeamIdentifier", ["OTHERTEAM1"]),
        ]:
            with self.subTest(key=key, value=value):
                profile = copy.deepcopy(self.profile)
                profile[key] = value
                with self.assertRaises(ValueError):
                    signing.export_options(profile, "BIDAYAH123")

    def test_rejects_expired_or_non_store_profiles(self):
        for patch in [
            {"ExpirationDate": datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(days=1)},
            {"ProvisionedDevices": ["device-id"]},
            {"ProvisionsAllDevices": True},
            {"Entitlements": {"application-identifier": "BIDAYAH123.com.alqari.bidayah", "get-task-allow": True}},
        ]:
            with self.subTest(patch=patch):
                with self.assertRaises(ValueError):
                    signing.export_options({**self.profile, **patch}, "BIDAYAH123")

    def test_rejects_environment_or_path_injection(self):
        for patch in [{"Name": "Bidayah\nINJECTED=true"}, {"UUID": "../../outside"}]:
            with self.subTest(patch=patch):
                with self.assertRaises(ValueError):
                    signing.export_options({**self.profile, **patch}, "BIDAYAH123")


class NativeBuildNumberTests(unittest.TestCase):
    def test_build_number_continuity_and_invalid_inputs(self):
        script = pathlib.Path(__file__).with_name("native-build-number.sh").resolve()
        for offset, run, expected in [
            ("1000", "1", "1001"), ("1000", "42", "1042"),
            ("0008", "0009", "17"), ("0", "1", "1"),
            ("2099999999", "1", "2100000000"),
            ("", "1", None), ("-1", "1", None), ("1.5", "1", None),
            ("1+2", "1", None), ("1000", "0", None), ("1000", "", None),
            ("1000", "$(echo injected)", None), ("2100000000", "1", None),
            ("999999999999999999999", "1", None),
        ]:
            with self.subTest(offset=offset, run=run):
                result = subprocess.run(
                    ["bash", script.as_posix()], text=True, capture_output=True,
                    env={**os.environ, "NATIVE_BUILD_NUMBER_OFFSET": offset, "GITHUB_RUN_NUMBER": run},
                )
                if expected is None:
                    self.assertNotEqual(result.returncode, 0)
                    self.assertIn("::error::", result.stderr)
                    self.assertEqual(result.stdout, "")
                else:
                    self.assertEqual(result.returncode, 0, result.stderr)
                    self.assertEqual(result.stdout.strip(), f"BIDAYAH_BUILD_NUMBER={expected}")

    def test_release_workflows_use_root_paths_and_shared_number(self):
        root = pathlib.Path(__file__).resolve().parents[1]
        for platform, setting in [
            ("android", "-PbidayahVersionCode=$BIDAYAH_BUILD_NUMBER"),
            ("ios", "CURRENT_PROJECT_VERSION=$BIDAYAH_BUILD_NUMBER"),
        ]:
            with self.subTest(platform=platform):
                source = (root / f".github/workflows/build-bidayah-{platform}.yml").read_text(encoding="utf-8")
                self.assertIn('bash scripts/native-build-number.sh >> "$GITHUB_ENV"', source)
                self.assertIn("NATIVE_BUILD_NUMBER_OFFSET: ${{ vars.NATIVE_BUILD_NUMBER_OFFSET }}", source)
                self.assertIn(setting, source)
                self.assertNotIn("qaida-app/", source)
        ios = (root / ".github/workflows/build-bidayah-ios.yml").read_text(encoding="utf-8")
        self.assertIn("github.event_name == 'workflow_dispatch' && inputs.upload_to_testflight", ios)


if __name__ == "__main__":
    unittest.main()
