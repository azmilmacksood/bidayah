import copy
import datetime
import importlib.util
import pathlib
import unittest

spec = importlib.util.spec_from_file_location("ios_signing", pathlib.Path(__file__).with_name("ios-signing.py"))
signing = importlib.util.module_from_spec(spec)
spec.loader.exec_module(signing)


class SigningProfileTests(unittest.TestCase):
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


if __name__ == "__main__":
    unittest.main()
