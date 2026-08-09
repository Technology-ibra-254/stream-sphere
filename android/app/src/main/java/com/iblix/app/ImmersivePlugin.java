package com.iblix.app;

import android.view.View;
import android.view.Window;

import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Immersive fullscreen control for the Android WebView.
 *
 * HTML5 fullscreen inside a Capacitor WebView keeps the status / navigation
 * bars visible, which crops the video on notched and gesture-bar devices.
 * The web player calls enter() when it goes fullscreen and exit() when it
 * leaves, so the picture truly covers the display edge to edge.
 */
@CapacitorPlugin(name = "ImmersivePlugin")
public class ImmersivePlugin extends Plugin {

    @PluginMethod
    public void enter(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            Window window = getActivity().getWindow();
            View decor = window.getDecorView();
            WindowCompat.setDecorFitsSystemWindows(window, false);
            WindowInsetsControllerCompat controller =
                    new WindowInsetsControllerCompat(window, decor);
            controller.hide(WindowInsetsCompat.Type.systemBars());
            controller.setSystemBarsBehavior(
                    WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            );
            call.resolve();
        });
    }

    @PluginMethod
    public void exit(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            Window window = getActivity().getWindow();
            View decor = window.getDecorView();
            WindowCompat.setDecorFitsSystemWindows(window, false);
            WindowInsetsControllerCompat controller =
                    new WindowInsetsControllerCompat(window, decor);
            controller.show(WindowInsetsCompat.Type.systemBars());
            call.resolve();
        });
    }
}
