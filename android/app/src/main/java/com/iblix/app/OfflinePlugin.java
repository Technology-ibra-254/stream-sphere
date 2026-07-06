package com.iblix.app;

import android.os.Environment;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.JSObject;

import java.io.File;

@CapacitorPlugin(name = "OfflinePlugin")
public class OfflinePlugin extends Plugin {

    @PluginMethod
    public void movieExists(PluginCall call) {

        String filename = call.getString("filename");

        JSObject ret = new JSObject();

        if (filename == null || filename.isEmpty()) {
            ret.put("exists", false);
            call.resolve(ret);
            return;
        }

        File folder = new File(
                Environment.getExternalStoragePublicDirectory(
                        Environment.DIRECTORY_DOCUMENTS
                ),
                "iBlix Movie Streams"
        );

        File movie = new File(folder, filename);

        ret.put("exists", movie.exists());
        ret.put("path", movie.getAbsolutePath());

        call.resolve(ret);
    }
}