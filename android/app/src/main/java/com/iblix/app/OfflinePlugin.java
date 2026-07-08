package com.iblix.app;

import android.os.Environment;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.File;

@CapacitorPlugin(name = "OfflinePlugin")
public class OfflinePlugin extends Plugin {

    @PluginMethod
    public void movieExists(PluginCall call) {

        String filename = call.getString("filename");

        JSObject ret = new JSObject();

        if (filename == null || filename.isEmpty()) {
            ret.put("exists", false);
            ret.put("path", "");
            call.resolve(ret);
            return;
        }

        File movie = new File(
                Environment.getExternalStoragePublicDirectory(
                        Environment.DIRECTORY_DOWNLOADS
                ),
                "iBlix Movie Streams/" + filename
        );

        ret.put("exists", movie.exists());
        ret.put("path", movie.getAbsolutePath());

        call.resolve(ret);
    }
}
