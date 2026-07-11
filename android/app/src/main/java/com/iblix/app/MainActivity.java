package com.iblix.app;

import android.os.Bundle;
import android.os.Environment;
import android.webkit.WebView;

import com.getcapacitor.BridgeActivity;

import java.io.File;

public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        // Allow trailers and other media to autoplay with audio without requiring a user gesture.
        WebView webView = bridge.getWebView();
        if (webView != null) {
            webView.getSettings().setMediaPlaybackRequiresUserGesture(false);
        }

        registerPlugin(DownloadPlugin.class);
        registerPlugin(OfflinePlugin.class);

        createIBlixFolder();
    }

    private void createIBlixFolder() {
        File downloads = Environment.getExternalStoragePublicDirectory(
                Environment.DIRECTORY_DOWNLOADS
        );

        File folder = new File(downloads, "iBlix Movie Streams");

        if (!folder.exists()) {
            folder.mkdirs();
        }
    }
}
