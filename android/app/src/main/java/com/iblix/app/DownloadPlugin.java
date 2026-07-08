package com.iblix.app;

import android.app.DownloadManager;
import android.content.Context;
import android.net.Uri;
import android.os.Environment;

import com.getcapacitor.JSObject;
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
        request.setDescription("Downloading with iBlix...");
        request.setNotificationVisibility(
                DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED
        );

        request.setAllowedOverMetered(true);
        request.setAllowedOverRoaming(true);

        request.setMimeType("video/mp4");

        request.setDestinationInExternalPublicDir(
                Environment.DIRECTORY_DOWNLOADS,
                "iBlix Movie Streams/" + filename
        );

        DownloadManager manager =
                (DownloadManager) getContext().getSystemService(Context.DOWNLOAD_SERVICE);

        long id = manager.enqueue(request);

        JSObject ret = new JSObject();
        ret.put("downloadId", id);

        call.resolve(ret);
    }
}
