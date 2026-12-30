package ke.enkaji.play;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ClipData;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.Window;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import androidx.core.content.FileProvider;
import androidx.webkit.WebViewAssetLoader;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;

/**
 * Enkaji Play as an Android app. The whole website ships inside the APK (assets/www),
 * served from a private https origin so storage, IndexedDB and the microphone work.
 * Nothing is loaded from the internet. Plan with AI, opted-in play counts and opted-in assessment ratings call the live site's API.
 * There is no computer voice: the app plays only the recorded voices inside assets/www/voice.
 */
public class MainActivity extends Activity {
    private static final String APP_HOST = "appassets.androidplatform.net";
    private static final String START = "https://" + APP_HOST + "/assets/www/index.html";
    private static final int MIC_REQUEST = 7;
    private WebView web;
    private PermissionRequest pendingMic;
    private static final int PHOTO_REQUEST = 8;
    private ValueCallback<Uri[]> pendingPhoto; // the assessment page is waiting for a picture
    private File camFile;

    @SuppressLint({"SetJavaScriptEnabled", "JavascriptInterface"})
    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        Window w = getWindow();
        w.setStatusBarColor(Color.parseColor("#B71C1C"));

        final WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        clear(shared("camera"), 0); clear(shared("pack"), 3600000L); // nothing is left behind; a pack gets an hour to reach the app it was shared to
        web = new WebView(this);
        setContentView(web);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);

        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
                return loader.shouldInterceptRequest(req.getUrl());
            }
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                Uri u = req.getUrl();
                if (isApp(u)) return false;
                // Outside links (e.g. Care for Education) open in the phone's browser; other schemes (intent:, file:, javascript:) are dropped.
                if (!"https".equals(u.getScheme()) && !"http".equals(u.getScheme())) return true;
                try { startActivity(new android.content.Intent(android.content.Intent.ACTION_VIEW, u)); } catch (Exception ignored) { }
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> done, FileChooserParams params) {
                if (pendingPhoto != null) pendingPhoto.onReceiveValue(null);
                pendingPhoto = done; camFile = null;
                try {
                    if (params.isCaptureEnabled()) {
                        // The camera writes to the app's private cache, never to the phone's gallery.
                        File dir = shared("camera"); clear(dir, 0);
                        camFile = new File(dir, "photo-" + System.currentTimeMillis() + ".jpg");
                        Uri out = uri(camFile);
                        Intent cam = new Intent(MediaStore.ACTION_IMAGE_CAPTURE).putExtra(MediaStore.EXTRA_OUTPUT, out);
                        cam.setClipData(ClipData.newRawUri("", out)); // passes the permission below on every Android version
                        cam.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
                        startActivityForResult(cam, PHOTO_REQUEST);
                    } else {
                        startActivityForResult(new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/*"), PHOTO_REQUEST);
                    }
                } catch (Exception e) { pendingPhoto = null; return false; }
                return true;
            }
            @Override
            public void onPermissionRequest(final PermissionRequest request) {
                // Mama's Voice recorder asks for the microphone. Only the app's own origin gets it, and only audio.
                String[] res = request.getResources();
                if (!isApp(request.getOrigin()) || res.length != 1 || !PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(res[0])) { request.deny(); return; }
                if (Build.VERSION.SDK_INT >= 23 && checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
                    pendingMic = request;
                    requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, MIC_REQUEST);
                } else {
                    request.grant(request.getResources());
                }
            }
        });
        web.addJavascriptInterface(new Bridge(), "EnkajiApp");


        if (state != null) web.restoreState(state); else web.loadUrl(START);
    }

    private static boolean isApp(Uri u) {
        return u != null && "https".equals(u.getScheme()) && APP_HOST.equals(u.getHost());
    }

    private File shared(String sub) { File d = new File(getCacheDir(), "shared/" + sub); d.mkdirs(); return d; }
    /** Deletes the files older than age milliseconds. */
    private static void clear(File dir, long age) { File[] old = dir.listFiles(); if (old != null) for (File f : old) if (System.currentTimeMillis() - f.lastModified() >= age) f.delete(); }
    private Uri uri(File f) { return FileProvider.getUriForFile(this, getPackageName() + ".files", f); }

    @Override
    protected void onActivityResult(int code, int result, Intent data) {
        super.onActivityResult(code, result, data);
        if (code != PHOTO_REQUEST || pendingPhoto == null) return;
        Uri u = null;
        if (result == RESULT_OK) u = camFile != null ? (camFile.length() > 0 ? uri(camFile) : null) : data != null ? data.getData() : null;
        pendingPhoto.onReceiveValue(u == null ? null : new Uri[]{u});
        pendingPhoto = null;
    }

    /**
     * Seen from JavaScript as window.EnkajiApp: its presence tells the site it runs inside the app (no install banner).
     * fileStart, filePart and fileShare hand over one file (the evidence pack) in pieces, then open Android's share sheet.
     */
    public class Bridge {
        private File file;

        @JavascriptInterface
        public synchronized void fileStart(String name) {
            file = new File(shared("pack"), name.replaceAll("[^A-Za-z0-9._-]", "_"));
            file.delete(); // the same day's earlier pack: start again, do not add to it
        }

        /** Called once a photo has been taken in, so the camera's original (faces not hidden) does not stay in the cache. */
        @JavascriptInterface
        public void fileClear() { clear(shared("camera"), 0); }

        @JavascriptInterface
        public synchronized void filePart(String base64) throws IOException {
            if (file == null) return;
            try (FileOutputStream out = new FileOutputStream(file, true)) { out.write(Base64.decode(base64, Base64.DEFAULT)); }
        }

        @JavascriptInterface
        public synchronized void fileShare(String type) {
            if (file == null) return;
            Uri u = uri(file); file = null;
            Intent send = new Intent(Intent.ACTION_SEND).setType(type).putExtra(Intent.EXTRA_STREAM, u).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            send.setClipData(ClipData.newRawUri("", u));
            runOnUiThread(() -> startActivity(Intent.createChooser(send, null)));
        }
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] perms, int[] results) {
        if (code == MIC_REQUEST && pendingMic != null) {
            if (results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED) pendingMic.grant(pendingMic.getResources());
            else pendingMic.deny();
            pendingMic = null;
        }
    }

    @Override
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack(); else super.onBackPressed();
    }

    @Override protected void onSaveInstanceState(Bundle out) { super.onSaveInstanceState(out); web.saveState(out); }
    @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }
}
