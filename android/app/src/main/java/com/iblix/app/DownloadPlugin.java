package com.iblix.app;

import android.app.DownloadManager;
import android.content.Context;
import android.net.Uri;
import android.os.Environment;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "DownloadPlugin")
public class DownloadPlugin extends Plugin {

    @PluginMethod
    public void downloadMovie(PluginCall call) {

        String url = call.getString("url");
        String filename = call.getString("filename");

        if (url == null || filename == null) {
            call.reject("Missing url or filename");
            return;
        }

        DownloadManager.Request request =
                new DownloadManager.Request(Uri.parse(url));

        request.setTitle(filename);
        request.setDescription("Downloading movie...");
        request.setNotificationVisibility(
                DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED
        );

        request.setDestinationInExternalPublicDir(
                Environment.DIRECTORY_DOWNLOADS,
                "iBlix Movie Streams/" + filename
        );

        DownloadManager manager =
                (DownloadManager) getContext().getSystemService(Context.DOWNLOAD_SERVICE);

        long downloadId = manager.enqueue(request);

        call.resolve();
    }

}
