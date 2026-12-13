package com.skywatch.app

import android.app.Application
import android.app.NotificationChannel
import android.app.NotificationManager
import android.media.AudioAttributes
import android.media.RingtoneManager
import android.os.Build

class SkyWatchApplication : Application() {
    override fun onCreate() {
        super.onCreate()
        createAlertChannel(this)
        AlertCheckWorker.ensureScheduled(this)
    }

    companion object {
        const val CHANNEL_ID = "skywatch_alerts"

        fun createAlertChannel(context: android.content.Context) {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                val manager = context.getSystemService(NotificationManager::class.java)
                val existing = manager.getNotificationChannel(CHANNEL_ID)
                if (existing != null) return
                val channel = NotificationChannel(
                    CHANNEL_ID,
                    "Региональные предупреждения SkyWatch",
                    NotificationManager.IMPORTANCE_HIGH
                ).apply {
                    description = "Дополнительные уведомления из независимого агрегатора публичных региональных сообщений"
                    enableVibration(true)
                    vibrationPattern = longArrayOf(0, 500, 250, 500, 250, 800)
                    setSound(
                        RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION),
                        AudioAttributes.Builder()
                            .setUsage(AudioAttributes.USAGE_NOTIFICATION)
                            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                            .build()
                    )
                }
                manager.createNotificationChannel(channel)
            }
        }
    }
}
