#!/usr/bin/env python3
"""Build a separate platform-only probe and test an already installed release APK."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import subprocess
import tempfile
import zipfile

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--serial", required=True, help="Isolated emulator serial, never a personal device")
parser.add_argument("--sdk", type=Path, default=os.environ.get("ANDROID_HOME"))
parser.add_argument("--jdk", type=Path, default=os.environ.get("JAVA_HOME"))
parser.add_argument("--debug-keystore", type=Path, required=True)
parser.add_argument("--output", type=Path, required=True, help="New directory for original device evidence")
args = parser.parse_args()
if not args.serial.startswith("emulator-"):
    parser.error("This probe only runs on an explicitly selected emulator")
if not args.sdk or not args.jdk:
    parser.error("Provide SDK and JDK paths")
args.output.mkdir(parents=True, exist_ok=False)
root = Path(__file__).resolve().parents[2]
source = Path(__file__).resolve().parent
metadata = json.loads((root / "docs/android/mobile-evidence/preview-release.json").read_text())
sdk = args.sdk.resolve()
build = sdk / "build-tools/35.0.0"
android_jar = sdk / "platforms/android-35/android.jar"
adb = [str(sdk / "platform-tools/adb"), "-s", args.serial]
env = dict(os.environ, JAVA_HOME=str(args.jdk), PATH=str(args.jdk / "bin") + os.pathsep + os.environ["PATH"])


def run(command, **kwargs):
    return subprocess.run([str(x) for x in command], check=True, env=env, text=True, capture_output=True, **kwargs).stdout


def shell(*command):
    return run([*adb, "shell", *command]).strip()


if shell("getprop", "sys.boot_completed") != "1":
    raise RuntimeError("Wait for the isolated emulator to finish booting")
if shell("settings", "get", "global", "airplane_mode_on") != "1":
    raise RuntimeError("Expected the previously configured offline QA device")
installed_path = shell("pm", "path", metadata["applicationId"])
if not installed_path.startswith("package:") or "\n" in installed_path:
    raise RuntimeError("Expected exactly one installed release APK")

with tempfile.TemporaryDirectory(prefix="llm-rendering-probe-") as temp:
    work = Path(temp)
    installed = work / "installed-release.apk"
    run([*adb, "pull", installed_path.removeprefix("package:"), installed])
    digest = hashlib.sha256(installed.read_bytes()).hexdigest()
    if digest != metadata["sha256"]:
        raise RuntimeError("Installed APK differs from the signed preview; refusing to alter its state")
    classes = work / "classes"
    classes.mkdir()
    dex = work / "dex"
    dex.mkdir()
    run([args.jdk / "bin/javac", "--release", "8", "-classpath", android_jar, "-d", classes, source / "RenderingPreferenceProbe.java"])
    run([args.jdk / "bin/jar", "cf", work / "probe.jar", "-C", classes, "."])
    run([build / "d8", "--lib", android_jar, "--min-api", "26", "--output", dex, work / "probe.jar"])
    unsigned = work / "probe-unsigned.apk"
    run([build / "aapt2", "link", "-I", android_jar, "--manifest", source / "AndroidManifest.xml", "-o", unsigned])
    with zipfile.ZipFile(unsigned, "a", zipfile.ZIP_DEFLATED) as archive:
        archive.write(dex / "classes.dex", "classes.dex")
    probe = work / "probe.apk"
    run([build / "zipalign", "-p", "4", unsigned, probe])
    run([build / "apksigner", "sign", "--ks", args.debug_keystore, "--ks-key-alias", "androiddebugkey", "--ks-pass", "pass:android", "--key-pass", "pass:android", probe])
    run([*adb, "install", "-r", probe])
    execution = run([*adb, "shell", "am", "instrument", "-w", "io.llminfra.explorer.qa.rendering/.RenderingPreferenceProbe"], timeout=120)
    (args.output / "instrumentation.txt").write_text(execution)
    run([*adb, "pull", "/sdcard/Android/data/io.llminfra.explorer.qa.rendering/files/rendering-probe/.", args.output])

result = json.loads((args.output / "result.json").read_text())
result["apkSHA256"] = digest
result["sourceCommit"] = metadata["commit"]
(args.output / "result.json").write_text(json.dumps(result, indent=2) + "\n")
if result.get("status") != "passed":
    raise RuntimeError(result.get("error", "Probe did not pass; see captured evidence"))
print(json.dumps({"status": "passed", "apkSHA256": digest, "modeSequence": [x["mode"] for x in result["observations"]], "launches": result["launches"], "output": str(args.output)}, indent=2))
