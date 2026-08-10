package com.iblix.app;

import android.app.UiModeManager;
import android.content.Context;
import android.content.res.Configuration;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.view.KeyEvent;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.WebView;

import androidx.core.view.WindowCompat;

import com.getcapacitor.BridgeActivity;
import com.getcapacitor.PluginHandle;

import java.io.File;

public class MainActivity extends BridgeActivity {

    private boolean isTelevision = false;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        isTelevision = detectTelevision();

        applyEdgeToEdge();

        WebView webView = bridge.getWebView();

        if (webView != null) {
            webView.getSettings().setMediaPlaybackRequiresUserGesture(false);
            webView.getSettings().setDomStorageEnabled(true);
            webView.getSettings().setJavaScriptEnabled(true);

            webView.setFocusable(true);
            webView.setFocusableInTouchMode(true);

            // Deep navy background behind web content.
            webView.setBackgroundColor(Color.parseColor("#0E1520"));

            if (isTelevision) {
                webView.evaluateJavascript(
                        "window.__IBLIX_TV__ = true;",
                        null
                );

                webView.requestFocus();
            }
        }

        registerPlugin(DownloadPlugin.class);
        registerPlugin(ImmersivePlugin.class);
        registerPlugin(OfflinePlugin.class);
        registerPlugin(PipPlugin.class);

        createIBlixFolder();
    }

    /**
     * Draw the app edge-to-edge.
     */
    private void applyEdgeToEdge() {
        Window window = getWindow();

        WindowCompat.setDecorFitsSystemWindows(window, false);

        window.setStatusBarColor(Color.TRANSPARENT);
        window.setNavigationBarColor(Color.TRANSPARENT);

        window.setBackgroundDrawableResource(R.color.iblixNavy);

        window.getDecorView().setBackgroundColor(
                Color.parseColor("#0E1520")
        );

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            WindowManager.LayoutParams params = window.getAttributes();

            params.layoutInDisplayCutoutMode =
                    WindowManager.LayoutParams
                            .LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;

            window.setAttributes(params);
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            window.setNavigationBarContrastEnforced(false);
            window.setStatusBarContrastEnforced(false);
        }

        // Keep system icons light on the dark background.
        View decor = window.getDecorView();

        decor.setSystemUiVisibility(
                decor.getSystemUiVisibility()
                        & ~View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR
        );
    }

    /**
     * Detect whether the app is running on Android TV / TV hardware.
     */
    private boolean detectTelevision() {
        UiModeManager uiModeManager =
                (UiModeManager) getSystemService(
                        Context.UI_MODE_SERVICE
                );

        if (uiModeManager != null &&
                uiModeManager.getCurrentModeType()
                        == Configuration.UI_MODE_TYPE_TELEVISION) {

            return true;
        }

        return getPackageManager().hasSystemFeature(
                "android.software.leanback"
        ) || getPackageManager().hasSystemFeature(
                "android.hardware.type.television"
        );
    }

    /**
     * Handle Android TV remote play/pause button.
     */
    @Override
    public boolean onKeyDown(int keyCode, KeyEvent event) {

        if (isTelevision &&
                keyCode == KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE) {

            WebView webView = bridge.getWebView();

            if (webView != null) {
                webView.evaluateJavascript(
                        "window.dispatchEvent(" +
                                "new CustomEvent('iblix-tv-play-pause')" +
                                ");",
                        null
                );

                return true;
            }
        }

        return super.onKeyDown(keyCode, event);
    }

    /**
     * Create the iBlix download directory.
     */
    private void createIBlixFolder() {

        File downloads =
                Environment.getExternalStoragePublicDirectory(
                        Environment.DIRECTORY_DOWNLOADS
                );

        File folder =
                new File(downloads, "iBlix Movie Streams");

        if (!folder.exists()) {
            folder.mkdirs();
        }
    }

    /**
     * Forward Picture-in-Picture state changes to the web layer.
     */
    @Override
    public void onPictureInPictureModeChanged(
            boolean isInPictureInPictureMode,
            Configuration newConfig) {

        super.onPictureInPictureModeChanged(
                isInPictureInPictureMode,
                newConfig
        );

        try {
            PluginHandle pipHandle =
                    getBridge().getPlugin("PipPlugin");

            if (pipHandle != null) {

                PipPlugin pip =
                        (PipPlugin) pipHandle.getInstance();

                if (pip != null) {
                    pip.notifyPipChanged(
                            isInPictureInPictureMode
                    );
                }
            }

        } catch (Exception e) {
            e.printStackTrace();
        }
    }
}
