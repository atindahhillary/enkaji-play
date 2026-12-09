package ke.enkaji.play;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.Window;
import android.webkit.PermissionRequest;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import androidx.webkit.WebViewAssetLoader;

/**
 * Enkaji Play as an Android app. The whole website ships inside the APK (assets/www),
 * served from a private https origin so storage, IndexedDB and the microphone work.
 * Nothing is loaded from the internet, except Plan with AI, which calls the live site's API.
 * There is no computer voice: the app plays only the recorded voices inside assets/www/voice.
 */
public class MainActivity extends Activity {
    private static final String APP_HOST = "appassets.androidplatform.net";
    private static final String START = "https://" + APP_HOST + "/assets/www/index.html";
    private static final int MIC_REQUEST = 7;
    private WebView web;
    private PermissionRequest pendingMic;

    @SuppressLint({"SetJavaScriptEnabled", "JavascriptInterface"})
    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        Window w = getWindow();
        w.setStatusBarColor(Color.parseColor("#B71C1C"));

        final WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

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

    /** Seen from JavaScript as window.EnkajiApp: its presence tells the site it runs inside the app (no install banner). */
    public class Bridge { }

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
