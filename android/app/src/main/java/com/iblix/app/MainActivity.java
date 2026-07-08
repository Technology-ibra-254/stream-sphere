package com.iblix.app;

import android.os.Bundle;
import android.os.Environment;

import com.getcapacitor.BridgeActivity;

import java.io.File;

public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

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
