package com.drivingacademy3d.app

import android.content.pm.ActivityInfo
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import android.view.View
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebSettings
import android.webkit.WebView
import android.app.Activity

class MainActivity : Activity() {
    companion object {
        private const val LOCAL_NETWORK_PERMISSION_REQUEST = 42
    }

    private lateinit var webView: WebView
    private lateinit var multiplayer: LocalMultiplayerManager
    private var pendingRoom: Pair<String, String>? = null

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        requestedOrientation = ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE
        enterImmersiveMode()
        multiplayer = LocalMultiplayerManager(this)
        webView = WebView(this).apply {
            setBackgroundColor(android.graphics.Color.rgb(9, 16, 26))
            settings.apply {
                javaScriptEnabled = true
                domStorageEnabled = true
                allowFileAccess = true
                allowContentAccess = false
                mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
                mediaPlaybackRequiresUserGesture = true
            }
            webChromeClient = WebChromeClient()
            addJavascriptInterface(AcademyBridge(), "AcademyNative")
            loadUrl("file:///android_asset/www/index.html")
        }
        setContentView(webView)
    }

    private fun enterImmersiveMode() {
        window.decorView.systemUiVisibility = (
            View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                or View.SYSTEM_UI_FLAG_FULLSCREEN
                or View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                or View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                or View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                or View.SYSTEM_UI_FLAG_LAYOUT_STABLE
            )
    }

    private fun joinRoom(code: String, playerName: String) {
        val permission = if (Build.VERSION.SDK_INT >= 33) {
            android.Manifest.permission.NEARBY_WIFI_DEVICES
        } else {
            android.Manifest.permission.ACCESS_FINE_LOCATION
        }
        if (checkSelfPermission(permission) != PackageManager.PERMISSION_GRANTED) {
            pendingRoom = code to playerName
            requestPermissions(arrayOf(permission), LOCAL_NETWORK_PERMISSION_REQUEST)
            return
        }
        multiplayer.joinRoom(code) { host, port, error ->
            val hostValue = host?.let { "'${it.replace("'", "")}'" } ?: "null"
            val errorValue = error?.let { "'${it.replace("'", "")}'" } ?: "null"
            runOnUiThread {
                webView.evaluateJavascript(
                    "window.onRoomReady && window.onRoomReady($hostValue,$port,$errorValue)",
                    null
                )
            }
        }
    }

    @Deprecated("Permission callback is required for local network discovery.")
    override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<out String>, grantResults: IntArray) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        if (requestCode != LOCAL_NETWORK_PERMISSION_REQUEST) return
        val room = pendingRoom ?: return
        pendingRoom = null
        if (grantResults.firstOrNull() == PackageManager.PERMISSION_GRANTED) {
            joinRoom(room.first, room.second)
        } else {
            webView.evaluateJavascript(
                "window.onRoomReady && window.onRoomReady(null,8766,'Local network permission was denied.')",
                null
            )
        }
    }

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (hasFocus) enterImmersiveMode()
    }

    override fun onDestroy() {
        multiplayer.stop()
        webView.removeJavascriptInterface("AcademyNative")
        webView.destroy()
        super.onDestroy()
    }

    inner class AcademyBridge {
        @JavascriptInterface
        fun joinRoom(code: String, playerName: String) {
            this@MainActivity.joinRoom(code, playerName)
        }

        @JavascriptInterface
        fun leaveRoom() = multiplayer.leaveRoom()
    }
}
