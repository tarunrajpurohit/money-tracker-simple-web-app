package com.tarunrajpurohit.pocketledger;

import android.content.Intent;
import android.net.Uri;
import android.util.Base64;
import androidx.core.content.FileProvider;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;

@CapacitorPlugin(name = "NativeShare")
public class NativeSharePlugin extends Plugin {

    @PluginMethod
    public void shareText(PluginCall call) {
        String title = call.getString("title", "Share");
        String text = call.getString("text", "");
        if (text.isEmpty()) {
            call.reject("Text is empty");
            return;
        }

        Intent sendIntent = new Intent(Intent.ACTION_SEND);
        sendIntent.setType("text/plain");
        sendIntent.putExtra(Intent.EXTRA_SUBJECT, title);
        sendIntent.putExtra(Intent.EXTRA_TEXT, text);

        Intent chooser = Intent.createChooser(sendIntent, title);
        getActivity().runOnUiThread(() -> {
            getActivity().startActivity(chooser);
            call.resolve();
        });
    }

    @PluginMethod
    public void shareFile(PluginCall call) {
        String title = call.getString("title", "Share");
        String filename = call.getString("filename", "pocket-ledger.png");
        String mimeType = call.getString("mimeType", "application/octet-stream");
        String base64Data = call.getString("base64Data", "");

        if (base64Data.isEmpty()) {
            call.reject("File data is empty");
            return;
        }

        String safeName = new File(filename).getName();
        File shareDir = new File(getContext().getCacheDir(), "share");
        if (!shareDir.exists() && !shareDir.mkdirs()) {
            call.reject("Could not create share directory");
            return;
        }

        File outFile = new File(shareDir, safeName);
        try {
            byte[] decoded = Base64.decode(base64Data, Base64.DEFAULT);
            try (FileOutputStream fos = new FileOutputStream(outFile)) {
                fos.write(decoded);
            }
        } catch (IllegalArgumentException | IOException e) {
            call.reject("Failed to write share file: " + e.getMessage());
            return;
        }

        String authority = getContext().getPackageName() + ".fileprovider";
        Uri contentUri = FileProvider.getUriForFile(getContext(), authority, outFile);

        Intent shareIntent = new Intent(Intent.ACTION_SEND);
        shareIntent.setType(mimeType);
        shareIntent.putExtra(Intent.EXTRA_SUBJECT, title);
        shareIntent.putExtra(Intent.EXTRA_STREAM, contentUri);
        shareIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);

        Intent chooser = Intent.createChooser(shareIntent, title);
        getActivity().runOnUiThread(() -> {
            getActivity().startActivity(chooser);
            call.resolve();
        });
    }
}
