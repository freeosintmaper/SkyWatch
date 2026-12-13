package com.skywatch.app

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.widget.RemoteViews
import org.json.JSONArray
import org.json.JSONObject

class SkyWatchWidgetProvider : AppWidgetProvider() {
    override fun onUpdate(
        context: Context,
        appWidgetManager: AppWidgetManager,
        appWidgetIds: IntArray
    ) {
        appWidgetIds.forEach { id -> updateWidget(context, appWidgetManager, id) }
    }

    private fun updateWidget(context: Context, manager: AppWidgetManager, widgetId: Int) {
        val prefs = context.getSharedPreferences(AlertCheckWorker.PREFS_NAME, Context.MODE_PRIVATE)
        val enabled = prefs.getBoolean(AlertCheckWorker.KEY_MONITORING_ENABLED, true)
        val regions = runCatching {
            JSONArray(prefs.getString(AlertCheckWorker.KEY_REGIONS, "[]") ?: "[]")
        }.getOrElse { JSONArray() }
        val states = runCatching {
            JSONObject(prefs.getString(AlertCheckWorker.KEY_STATES, "{}") ?: "{}")
        }.getOrElse { JSONObject() }
        val apiUpdatedAt = prefs.getLong(AlertCheckWorker.KEY_API_UPDATED_AT, 0L)
        val activeCount = (0 until regions.length()).count { index ->
            val code = regions.optString(index)
            val state = states.optString(code, "")
            state.isNotBlank() && state != "clear"
        }
        val ageMs = if (apiUpdatedAt > 0L) System.currentTimeMillis() - apiUpdatedAt else Long.MAX_VALUE
        val fresh = ageMs >= -5 * 60_000L && ageMs <= 5 * 60_000L

        val mainText = when {
            !enabled -> "Фоновый мониторинг выключен"
            regions.length() == 0 -> "Добавьте регионы в избранное"
            apiUpdatedAt <= 0L -> "Ожидается первый ответ от источника"
            !fresh -> "Нет свежего обновления"
            activeCount > 0 -> "В ленте есть активные записи в $activeCount регионах"
            else -> "В последнем снимке нет активных записей"
        }
        val ageText = when {
            apiUpdatedAt <= 0L -> "Возраст данных неизвестен"
            ageMs < 0L -> "Время источника отличается от времени устройства"
            else -> "Обновление источника: ${ageMs / 60_000L} мин назад"
        }
        val footnote = if (regions.length() > 0) {
            "${regions.length()} избранных регионов · отсутствие записей не означает безопасность"
        } else {
            "Откройте SkyWatch и выберите регионы"
        }

        val views = RemoteViews(context.packageName, R.layout.widget_skywatch)
        views.setTextViewText(R.id.widgetStatus, mainText)
        views.setTextViewText(R.id.widgetMeta, ageText)
        views.setTextViewText(R.id.widgetFootnote, footnote)
        views.setTextViewText(R.id.widgetMonitoring, if (enabled) "МОНИТОРИНГ ВКЛЮЧЁН" else "МОНИТОРИНГ ВЫКЛЮЧЕН")

        val intent = Intent(context, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
        }
        val pending = PendingIntent.getActivity(
            context,
            widgetId,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        views.setOnClickPendingIntent(R.id.widgetRoot, pending)
        manager.updateAppWidget(widgetId, views)
    }

    companion object {
        fun updateAll(context: Context) {
            val manager = AppWidgetManager.getInstance(context)
            val component = ComponentName(context, SkyWatchWidgetProvider::class.java)
            val ids = manager.getAppWidgetIds(component)
            if (ids.isNotEmpty()) {
                val provider = SkyWatchWidgetProvider()
                ids.forEach { id -> provider.updateWidget(context, manager, id) }
            }
        }
    }
}
