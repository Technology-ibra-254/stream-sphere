package com.iblix.app;

import android.app.Activity;
import android.app.PictureInPictureParams;
import android.os.Build;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Native Picture-in-Picture support for iBlix.
 */
@CapacitorPlugin(name = "PipPlugin")
public class PipPlugin extends Plugin {

    /**
     * Called by MainActivity when PiP state changes.
     */
    public void notifyPipChanged(boolean active) {
        JSObject data = new JSObject();
        data.put("active", active);
        notifyListeners("pipModeChange", data, true);
    }

    /**
     * Enter Android Picture-in-Picture mode.
     */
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

            } catch (Exception e) {
                call.reject(
                        "Failed to enter Picture-in-Picture: "
                                + e.getMessage()
                );
            }
        });
    }

    /**
     * Exit Picture-in-Picture.
     *
     * Android does not provide an exitPictureInPicture() API.
     * Moving the task back allows Android to leave the PiP state
     * through the normal activity/task lifecycle.
     */
    @PluginMethod
    public void exit(PluginCall call) {
        Activity activity = getActivity();

        if (activity == null) {
            call.reject("No activity");
            return;
        }

        activity.runOnUiThread(() -> {
            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                        && activity.isInPictureInPictureMode()) {

                    activity.moveTaskToBack(true);
                }

                call.resolve();

            } catch (Exception e) {
                call.reject(
                        "Failed to exit Picture-in-Picture: "
                                + e.getMessage()
                );
            }
        });
    }

    /**
     * Check whether the Android version supports PiP.
     */
    @PluginMethod
    public void isSupported(PluginCall call) {
        JSObject data = new JSObject();
        data.put(
                "supported",
                Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
        );
        call.resolve(data);
    }
}
