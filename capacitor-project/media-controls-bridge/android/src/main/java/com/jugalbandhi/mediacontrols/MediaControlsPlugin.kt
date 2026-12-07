package com.jugalbandhi.mediacontrols

import android.content.Context
import android.content.Intent
import android.os.Build
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin

/**
 * Bridges narration (Web Audio in the WebView) to a foreground media service so
 * playback survives the app being backgrounded / the screen locking, and shows
 * a system media notification with play/pause/previous/next.
 */
@CapacitorPlugin(name = "MediaControls")
class MediaControlsPlugin : Plugin() {

    override fun load() {
        MediaBridge.listener = { action ->
            val data = JSObject().put("action", action)
            notifyListeners("command", data)
        }
    }

    @PluginMethod
    fun update(call: PluginCall) {
        val ctx: Context = context
        val intent = Intent(ctx, MediaPlaybackService::class.java).apply {
            action = MediaPlaybackService.ACTION_UPDATE
            putExtra("title", call.getString("title") ?: "Jugalbandhi Self")
            putExtra("subtitle", call.getString("subtitle") ?: "")
            putExtra("playing", call.getBoolean("playing", true) ?: true)
        }
        try {
            if (Build.VERSION.SDK_INT >= 26) ctx.startForegroundService(intent) else ctx.startService(intent)
            call.resolve()
        } catch (e: Throwable) {
            // e.g. ForegroundServiceStartNotAllowedException — narration still works in foreground.
            call.resolve()
        }
    }

    @PluginMethod
    fun stop(call: PluginCall) {
        try {
            context.startService(Intent(context, MediaPlaybackService::class.java).apply {
                action = MediaPlaybackService.ACTION_STOP
            })
        } catch (e: Throwable) { /* service not running */ }
        call.resolve()
    }

    // Keep the WebView (and its Web Audio clock/timers) running while backgrounded
    // only when a media session is active.
    override fun handleOnPause() {
        if (MediaBridge.active) {
            try { bridge.webView.resumeTimers() } catch (e: Throwable) {}
        }
    }

    override fun handleOnStop() {
        if (MediaBridge.active) {
            try { bridge.webView.onResume(); bridge.webView.resumeTimers() } catch (e: Throwable) {}
        }
    }
}

/** Process-wide hand-off between the service (notification buttons) and the plugin. */
object MediaBridge {
    @Volatile var listener: ((String) -> Unit)? = null
    @Volatile var active: Boolean = false
}
