package com.jugalbandhi.mediacontrols

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Intent
import android.content.pm.ServiceInfo
import android.media.MediaMetadata
import android.media.session.MediaSession
import android.media.session.PlaybackState
import android.os.Build
import android.os.IBinder

/**
 * Foreground service (type mediaPlayback) holding a MediaSession and its
 * notification. The service does not play audio itself; it keeps the process
 * alive and surfaces controls. Button presses are forwarded to JS via MediaBridge.
 */
class MediaPlaybackService : Service() {

    companion object {
        const val ACTION_UPDATE = "com.jugalbandhi.mediacontrols.UPDATE"
        const val ACTION_STOP = "com.jugalbandhi.mediacontrols.STOP"
        const val ACTION_CMD_PLAY = "com.jugalbandhi.mediacontrols.CMD_PLAY"
        const val ACTION_CMD_PAUSE = "com.jugalbandhi.mediacontrols.CMD_PAUSE"
        const val ACTION_CMD_NEXT = "com.jugalbandhi.mediacontrols.CMD_NEXT"
        const val ACTION_CMD_PREV = "com.jugalbandhi.mediacontrols.CMD_PREV"
        private const val CHANNEL_ID = "jb_narration"
        private const val NOTIF_ID = 3001
    }

    private var session: MediaSession? = null
    private var title = "Jugalbandhi Self"
    private var subtitle = ""
    private var playing = true
    private var isForeground = false

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        val nm = getSystemService(NOTIFICATION_SERVICE) as NotificationManager
        if (Build.VERSION.SDK_INT >= 26) {
            nm.createNotificationChannel(
                NotificationChannel(CHANNEL_ID, "Narration", NotificationManager.IMPORTANCE_LOW).apply {
                    setShowBadge(false)
                }
            )
        }
        session = MediaSession(this, "JugalbandhiNarration").apply {
            setCallback(object : MediaSession.Callback() {
                override fun onPlay() { MediaBridge.listener?.invoke("play") }
                override fun onPause() { MediaBridge.listener?.invoke("pause") }
                override fun onSkipToNext() { MediaBridge.listener?.invoke("next") }
                override fun onSkipToPrevious() { MediaBridge.listener?.invoke("previous") }
            })
            isActive = true
        }
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        when (intent?.action) {
            ACTION_UPDATE -> {
                title = intent.getStringExtra("title") ?: title
                subtitle = intent.getStringExtra("subtitle") ?: subtitle
                playing = intent.getBooleanExtra("playing", true)
                MediaBridge.active = true
                render()
            }
            ACTION_CMD_PLAY -> MediaBridge.listener?.invoke("play")
            ACTION_CMD_PAUSE -> MediaBridge.listener?.invoke("pause")
            ACTION_CMD_NEXT -> MediaBridge.listener?.invoke("next")
            ACTION_CMD_PREV -> MediaBridge.listener?.invoke("previous")
            ACTION_STOP -> { shutDown(); return START_NOT_STICKY }
            else -> {
                // Restarted by the system with no intent: nothing to show.
                if (!isForeground) { shutDown(); return START_NOT_STICKY }
            }
        }
        return START_NOT_STICKY
    }

    private fun action(icon: Int, label: String, act: String): Notification.Action {
        val pi = PendingIntent.getService(
            this, act.hashCode(),
            Intent(this, MediaPlaybackService::class.java).setAction(act),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        return Notification.Action.Builder(
            android.graphics.drawable.Icon.createWithResource(this, icon), label, pi
        ).build()
    }

    private fun render() {
        session?.setMetadata(
            MediaMetadata.Builder()
                .putString(MediaMetadata.METADATA_KEY_TITLE, title)
                .putString(MediaMetadata.METADATA_KEY_ARTIST, subtitle)
                .build()
        )
        session?.setPlaybackState(
            PlaybackState.Builder()
                .setActions(
                    PlaybackState.ACTION_PLAY or PlaybackState.ACTION_PAUSE or PlaybackState.ACTION_PLAY_PAUSE or
                        PlaybackState.ACTION_SKIP_TO_NEXT or PlaybackState.ACTION_SKIP_TO_PREVIOUS
                )
                .setState(
                    if (playing) PlaybackState.STATE_PLAYING else PlaybackState.STATE_PAUSED,
                    PlaybackState.PLAYBACK_POSITION_UNKNOWN, if (playing) 1f else 0f
                )
                .build()
        )

        val launch = packageManager.getLaunchIntentForPackage(packageName)
        val contentPi = PendingIntent.getActivity(
            this, 0, launch ?: Intent(), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        val builder = if (Build.VERSION.SDK_INT >= 26) Notification.Builder(this, CHANNEL_ID)
                      else @Suppress("DEPRECATION") Notification.Builder(this)
        builder
            .setSmallIcon(applicationInfo.icon)
            .setContentTitle(title)
            .setContentText(subtitle)
            .setContentIntent(contentPi)
            .setOnlyAlertOnce(true)
            .setVisibility(Notification.VISIBILITY_PUBLIC)
            .addAction(action(android.R.drawable.ic_media_previous, "Previous", ACTION_CMD_PREV))
            .addAction(
                if (playing) action(android.R.drawable.ic_media_pause, "Pause", ACTION_CMD_PAUSE)
                else action(android.R.drawable.ic_media_play, "Play", ACTION_CMD_PLAY)
            )
            .addAction(action(android.R.drawable.ic_media_next, "Next", ACTION_CMD_NEXT))
            .setStyle(
                Notification.MediaStyle()
                    .setMediaSession(session?.sessionToken)
                    .setShowActionsInCompactView(0, 1, 2)
            )
            .setOngoing(playing)
        val notification = builder.build()

        // startForegroundService() obliges us to call startForeground() promptly,
        // even if the first update happens to be a paused state.
        if (!isForeground) {
            if (Build.VERSION.SDK_INT >= 29) {
                startForeground(NOTIF_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK)
            } else {
                startForeground(NOTIF_ID, notification)
            }
            isForeground = true
        } else {
            (getSystemService(NOTIFICATION_SERVICE) as NotificationManager).notify(NOTIF_ID, notification)
        }
        if (!playing) {
            // Paused: keep the notification (so Play works) but let it be swiped away.
            stopForeground(STOP_FOREGROUND_DETACH)
            isForeground = false
            (getSystemService(NOTIFICATION_SERVICE) as NotificationManager).notify(NOTIF_ID, notification)
        }
    }

    private fun shutDown() {
        MediaBridge.active = false
        stopForeground(STOP_FOREGROUND_REMOVE)
        (getSystemService(NOTIFICATION_SERVICE) as NotificationManager).cancel(NOTIF_ID)
        isForeground = false
        stopSelf()
    }

    override fun onDestroy() {
        MediaBridge.active = false
        session?.release()
        session = null
        super.onDestroy()
    }

    override fun onTaskRemoved(rootIntent: Intent?) {
        // User swiped the app away: tell JS nothing (it's gone) and stop.
        shutDown()
        super.onTaskRemoved(rootIntent)
    }
}
