package io.llminfra.explorer.qa.rendering;

import android.app.Instrumentation;
import android.app.UiAutomation;
import android.graphics.Bitmap;
import android.os.Bundle;
import android.os.ParcelFileDescriptor;
import android.os.SystemClock;
import android.view.accessibility.AccessibilityNodeInfo;
import org.json.JSONArray;
import org.json.JSONObject;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.nio.charset.StandardCharsets;

/** External UI probe: does not rebuild, instrument, or read private data from the release APK. */
public final class RenderingPreferenceProbe extends Instrumentation {
    static final String APP = "io.llminfra.explorer";
    static final String CONTENT = "724b0ecbf295bff5b62c";
    UiAutomation ui;
    File output;
    final JSONArray launches = new JSONArray();
    final JSONArray observations = new JSONArray();

    @Override public void onCreate(Bundle arguments) { super.onCreate(arguments); start(); }

    @Override public void onStart() {
        JSONObject report = new JSONObject();
        int code = 0;
        try {
            ui = getUiAutomation();
            output = new File(getContext().getExternalFilesDir(null), "rendering-probe");
            require(output.mkdirs() || output.isDirectory(), "Cannot create evidence directory");
            // Only remove this probe's diagnostic image, never target-app data or preferences.
            File staleFailure = new File(output, "rendering-failure.png");
            require(!staleFailure.exists() || staleFailure.delete(), "Cannot clear old diagnostic screenshot");
            require(shell("settings get global airplane_mode_on").trim().equals("1"), "Device must remain offline");
            report.put("contentId", CONTENT);
            report.put("airplaneMode", true);
            report.put("releaseApkPath", shell("pm path " + APP).trim());

            // Normalize through the real menu so the test is repeatable from either saved mode.
            coldStart();
            click("More");
            if (!ui.getRootInActiveWindow().findAccessibilityNodeInfosByText("Use smooth rendering").isEmpty()) {
                click("Use smooth rendering");
                click("More");
            }
            click("Use compatibility rendering (slower)");
            checkLibrary("Compatibility", "rendering-compatibility-before-restart");
            click("Close");

            coldStart();
            checkLibrary("Compatibility", "rendering-compatibility-after-restart");
            click("Close");
            click("More");
            waitText("Use smooth rendering", true);
            screenshot("rendering-compatibility-menu");
            click("Use smooth rendering");
            checkLibrary("Smooth", "rendering-smooth-switched");
            click("Close");
            click("More");
            waitText("Use compatibility rendering (slower)", true);
            screenshot("rendering-smooth-menu");
            click("Offline library");
            waitText("Rendering: Smooth", false);
            click("Close");

            // A second process boundary confirms the restored Smooth choice is also persisted.
            coldStart();
            checkLibrary("Smooth", "rendering-smooth-after-restart");
            click("Close");
            // Native dialog state is asserted automatically; inspect the saved WebView visually.
            waitText("More", true);
            screenshot("rendering-smooth-home");
            report.put("status", "passed");
            code = -1;
        } catch (Throwable failure) {
            try {
                report.put("status", "failed");
                report.put("error", failure.toString());
                if (ui != null && output != null) screenshot("rendering-failure");
            } catch (Throwable ignored) { }
        } finally {
            try {
                report.put("launches", launches);
                report.put("observations", observations);
                write(new File(output, "result.json"), report.toString(2).getBytes(StandardCharsets.UTF_8));
            } catch (Throwable ignored) { }
            Bundle result = new Bundle();
            result.putString("stream", report.toString() + "\n");
            finish(code, result);
        }
    }

    void coldStart() throws Exception {
        String oldPid = shell("pidof " + APP).trim();
        shell("am force-stop " + APP);
        require(shell("pidof " + APP).trim().isEmpty(), "Old app process still exists");
        String launch = shell("am start -W -n " + APP + "/.MainActivity");
        require(!launch.contains("Error:"), launch);
        waitText("More", true);
        String newPid = shell("pidof " + APP).trim();
        require(!newPid.isEmpty() && !newPid.equals(oldPid), "App process did not restart");
        launches.put(new JSONObject().put("previousPid", oldPid).put("newPid", newPid).put("launch", launch));
    }

    void checkLibrary(String mode, String image) throws Exception {
        click("More");
        click("Offline library");
        String text = waitText("Rendering: " + mode, false).getText().toString();
        require(text.contains("Content: " + CONTENT) && text.contains("App: 1.0.1"), "Unexpected app/content identity: " + text);
        observations.put(new JSONObject().put("pid", shell("pidof " + APP).trim()).put("mode", mode).put("dialog", text).put("screenshot", image + ".png"));
        screenshot(image);
    }

    AccessibilityNodeInfo waitText(String value, boolean exact) throws Exception {
        long deadline = SystemClock.uptimeMillis() + 20000;
        do {
            AccessibilityNodeInfo root = ui.getRootInActiveWindow();
            if (root != null) {
                for (AccessibilityNodeInfo node : root.findAccessibilityNodeInfosByText(value)) {
                    String text = String.valueOf(node.getText());
                    String description = String.valueOf(node.getContentDescription());
                    if (node.isVisibleToUser() && (!exact || text.equalsIgnoreCase(value) || description.equalsIgnoreCase(value))) return node;
                }
            }
            SystemClock.sleep(150);
        } while (SystemClock.uptimeMillis() < deadline);
        throw new AssertionError("UI text not visible: " + value);
    }

    void click(String label) throws Exception {
        AccessibilityNodeInfo node = waitText(label, true);
        while (node != null && !node.isClickable()) node = node.getParent();
        require(node != null && node.performAction(AccessibilityNodeInfo.ACTION_CLICK), "Cannot click: " + label);
        try { ui.waitForIdle(200, 1500); } catch (Exception ignored) { }
    }

    String shell(String command) throws Exception {
        try (ParcelFileDescriptor descriptor = ui.executeShellCommand(command);
             ParcelFileDescriptor.AutoCloseInputStream input = new ParcelFileDescriptor.AutoCloseInputStream(descriptor);
             ByteArrayOutputStream bytes = new ByteArrayOutputStream()) {
            byte[] buffer = new byte[8192]; int n;
            while ((n = input.read(buffer)) != -1) bytes.write(buffer, 0, n);
            return bytes.toString("UTF-8");
        }
    }

    void screenshot(String name) throws Exception {
        // Accessibility can expose a new dialog before its first compositor frame is presented.
        try { ui.waitForIdle(500, 3000); } catch (Exception ignored) { }
        // Keep the actual dialog on screen through the emulator's presentation delay and transitions.
        SystemClock.sleep(1500);
        Bitmap bitmap = ui.takeScreenshot();
        require(bitmap != null, "Screenshot failed");
        try (FileOutputStream stream = new FileOutputStream(new File(output, name + ".png"))) {
            require(bitmap.compress(Bitmap.CompressFormat.PNG, 100, stream), "Cannot save screenshot");
        } finally { bitmap.recycle(); }
    }

    static void write(File file, byte[] bytes) throws Exception {
        try (FileOutputStream stream = new FileOutputStream(file)) { stream.write(bytes); }
    }
    static void require(boolean passed, String message) { if (!passed) throw new AssertionError(message); }
}
