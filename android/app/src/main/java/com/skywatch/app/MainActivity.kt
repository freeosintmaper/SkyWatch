package com.skywatch.app

import android.Manifest
import android.app.Activity
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.webkit.JavascriptInterface
import android.webkit.GeolocationPermissions
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.core.app.ActivityCompat
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.webkit.WebViewAssetLoader
import kotlin.random.Random

class MainActivity : Activity() {
    private lateinit var webView: WebView
    private val channelId = SkyWatchApplication.CHANNEL_ID
    private val requestCode = 4107
    private val locationRequestCode = 4108
    private var pendingGeoCallback: GeolocationPermissions.Callback? = null
    private var pendingGeoOrigin: String? = null

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.statusBarColor = android.graphics.Color.rgb(11, 18, 32)
        window.navigationBarColor = android.graphics.Color.rgb(11, 18, 32)
        createNotificationChannel()

        val assetLoader = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        webView = WebView(this)
        webView.settings.javaScriptEnabled = true
        webView.settings.domStorageEnabled = true
        webView.settings.databaseEnabled = true
        webView.settings.setGeolocationEnabled(true)
        webView.settings.allowFileAccess = false
        webView.settings.allowContentAccess = false
        webView.settings.javaScriptCanOpenWindowsAutomatically = false
        webView.settings.setSupportMultipleWindows(false)
        webView.settings.mixedContentMode = android.webkit.WebSettings.MIXED_CONTENT_NEVER_ALLOW
        webView.settings.userAgentString = "${webView.settings.userAgentString} SkyWatch/1.2.0 (+https://github.com/freeosintmaper/SkyWatch)"
        webView.webChromeClient = object : WebChromeClient() {
            override fun onGeolocationPermissionsShowPrompt(
                origin: String,
                callback: GeolocationPermissions.Callback
            ) {
                val host = runCatching { Uri.parse(origin).host }.getOrNull()
                if (host != "appassets.androidplatform.net") {
                    callback.invoke(origin, false, false)
                    return
                }
                if (hasLocationPermission()) {
                    callback.invoke(origin, true, false)
                    return
                }
                pendingGeoOrigin = origin
                pendingGeoCallback = callback
                ActivityCompat.requestPermissions(
                    this@MainActivity,
                    arrayOf(Manifest.permission.ACCESS_COARSE_LOCATION, Manifest.permission.ACCESS_FINE_LOCATION),
                    locationRequestCode
                )
            }
        }
        webView.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(view: WebView?, request: WebResourceRequest) =
                assetLoader.shouldInterceptRequest(request.url)

            override fun shouldOverrideUrlLoading(view: WebView?, request: WebResourceRequest): Boolean {
                val uri: Uri = request.url
                return if (uri.host == "appassets.androidplatform.net") {
                    false
                } else {
                    // External links are opened by the system browser, never inside the app.
                    if (uri.scheme == "https" || uri.scheme == "http") {
                        runCatching { startActivity(Intent(Intent.ACTION_VIEW, uri)) }
                    }
                    true
                }
            }
        }
        webView.addJavascriptInterface(NativeNotifications(this), "SkyWatchNative")
        setContentView(webView)
        if (Build.VERSION.SDK_INT >= 35) {
            // Android 15+ enforces edge-to-edge for apps targeting API 35+.
            // Keep the WebView content clear of status/navigation bars and display cutouts.
            WindowCompat.setDecorFitsSystemWindows(window, false)
            ViewCompat.setOnApplyWindowInsetsListener(webView) { view, insets ->
                val safeInsets = insets.getInsets(
                    WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout()
                )
                view.setPadding(safeInsets.left, safeInsets.top, safeInsets.right, safeInsets.bottom)
                insets
            }
            ViewCompat.requestApplyInsets(webView)
        }
        webView.loadUrl("https://appassets.androidplatform.net/assets/site/index.html")
    }

    private fun createNotificationChannel() {
        SkyWatchApplication.createAlertChannel(this)
    }

    fun hasNotificationPermission(): Boolean =
        Build.VERSION.SDK_INT < 33 || ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED

    private fun hasLocationPermission(): Boolean =
        ContextCompat.checkSelfPermission(this, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED ||
            ContextCompat.checkSelfPermission(this, Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED

    fun requestNotificationPermission() {
        if (Build.VERSION.SDK_INT >= 33 && !hasNotificationPermission()) {
            ActivityCompat.requestPermissions(this, arrayOf(Manifest.permission.POST_NOTIFICATIONS), requestCode)
        } else {
            AlertCheckWorker.runNow(this)
            webView.post { webView.evaluateJavascript("if(typeof updatePermissionState==='function')updatePermissionState()", null) }
        }
    }

    fun postAlert(title: String, body: String) {
        if (!hasNotificationPermission()) return
        val intent = Intent(this, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP
        }
        val pending = PendingIntent.getActivity(this, 0, intent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        val notification = NotificationCompat.Builder(this, channelId)
            .setSmallIcon(R.mipmap.ic_launcher)
            .setContentTitle(title.take(100))
            .setContentText(body.take(240))
            .setStyle(NotificationCompat.BigTextStyle().bigText(body.take(1000)))
            .setContentIntent(pending)
            .setAutoCancel(true)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .build()
        NotificationManagerCompat.from(this).notify(Random.nextInt(1, Int.MAX_VALUE), notification)
    }

    override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<out String>, grantResults: IntArray) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        if (requestCode == this.requestCode) {
            if (hasNotificationPermission()) AlertCheckWorker.runNow(this)
            webView.post { webView.evaluateJavascript("if(typeof updatePermissionState==='function')updatePermissionState()", null) }
        } else if (requestCode == locationRequestCode) {
            val origin = pendingGeoOrigin
            val callback = pendingGeoCallback
            pendingGeoOrigin = null
            pendingGeoCallback = null
            if (origin != null && callback != null) {
                callback.invoke(origin, hasLocationPermission(), false)
            }
        }
    }

    override fun onDestroy() {
        pendingGeoCallback?.let { callback ->
            pendingGeoOrigin?.let { origin -> callback.invoke(origin, false, false) }
        }
        pendingGeoCallback = null
        pendingGeoOrigin = null
        super.onDestroy()
    }

    @Deprecated("Deprecated in Android API; retained for backward compatibility")
    override fun onBackPressed() {
        if (::webView.isInitialized && webView.canGoBack()) webView.goBack() else super.onBackPressed()
    }

    class NativeNotifications(private val activity: MainActivity) {
        @JavascriptInterface fun hasPermission(): Boolean = activity.hasNotificationPermission()
        @JavascriptInterface fun requestPermission() = activity.runOnUiThread { activity.requestNotificationPermission() }
        @JavascriptInterface fun showNotification(title: String, body: String) = activity.runOnUiThread { activity.postAlert(title, body) }
        @JavascriptInterface fun setMonitoredRegions(json: String) {
            AlertCheckWorker.saveRegions(activity.applicationContext, json)
        }
    }
}
