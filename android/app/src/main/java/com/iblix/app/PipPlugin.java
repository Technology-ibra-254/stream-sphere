package com.iblix.app;

import android.app.Activity;
import android.app.PictureInPictureParams;
import android.content.res.Configuration;
import android.os.Build;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Native Picture-in-Picture for the Android WebView.
 *
 * Android's WebView does NOT expose the HTML5 requestPictureInPicture() API,
 * so the web player cannot use PiP on its own. This plugin drives the native
 * enterPictureInPictureMode() path instead: the whole player window (the
 * video filling it) floats over other apps. The web layer hides its chrome
 * (nav / controls) while PiP is active so only the video is visible.
 */
@CapacitorPlugin(name = "PipPlugin")
public class PipPlugin extends Plugin {

    /** Called by MainActivity whenever Android enters or leaves PiP mode. */
    public void notifyPipChanged(boolean active) {
        JSObject data = new JSObject();
        data.put("active", active);
        notifyListeners("pipModeChange", data, true);
    }

    @PluginMethod
    public void enter(PluginCall call) {
        Activity activity = getActivity();
        if (activity == null) {
            call.reject("No activity");
            return;
        }
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
            call.reject("PiP requires Android 8.0+");
            return;
        }
        activity.runOnUiThread(() -> {
            try {
                PictureInPictureParams params =
                        new PictureInPictureParams.Builder().build();
                activity.enterPictureInPictureMode(params);
                call.resolve();
            } catch (IllegalStateException e) {
                // Already in PiP or not in the right lifecycle state.
                call.resolve();
            } catch (Exception e) {
                call.reject("enterPictureInPictureMode failed: " + e.getMessage());
            }
        });
    }

    @PluginMethod
    public void exit(PluginCall call) {
        Activity activity = getActivity();
        if (activity == null) {
            call.reject("No activity");
            return;
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            activity.runOnUiThread(activity::exitPictureInPicture);
        }
        call.resolve();
    }

    @PluginMethod
    public void isSupported(PluginCall call) {
        JSObject data = new JSObject();
        data.put("supported", Build.VERSION.SDK_INT >= Build.VERSION_CODES.O);
        call.resolve(data);
    }
}
