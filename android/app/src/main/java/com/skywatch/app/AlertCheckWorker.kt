package com.skywatch.app

import android.Manifest
import android.app.NotificationManager
import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import androidx.work.Constraints
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.Worker
import androidx.work.WorkerParameters
import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder
import java.time.Instant
import java.time.OffsetDateTime
import java.time.format.DateTimeParseException
import java.util.concurrent.TimeUnit

class AlertCheckWorker(context: Context, params: WorkerParameters) : Worker(context, params) {
    override fun doWork(): Result {
        val prefs = applicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        if (!prefs.getBoolean(KEY_MONITORING_ENABLED, true)) return Result.success()
        val monitored = runCatching { JSONArray(prefs.getString(KEY_REGIONS, "[]") ?: "[]") }.getOrNull()
            ?: return Result.failure()
        if (monitored.length() == 0) return Result.success()
        val regionCodes = (0 until monitored.length())
            .map { monitored.optString(it) }
            .filter { REGION_NAMES.containsKey(it) }
            .distinct()
        if (regionCodes.isEmpty()) return Result.success()
        if (Build.VERSION.SDK_INT >= 33 &&
            ContextCompat.checkSelfPermission(applicationContext, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
        ) return Result.success()

        var connection: HttpURLConnection? = null
        return try {
            val regionQuery = URLEncoder.encode(regionCodes.joinToString(","), Charsets.UTF_8.name())
            connection = (URL("$FEED_URL&region=$regionQuery").openConnection() as HttpURLConnection).apply {
                requestMethod = "GET"
                connectTimeout = 12_000
                readTimeout = 15_000
                useCaches = false
                setRequestProperty("Accept", "application/json")
                setRequestProperty("Cache-Control", "no-cache")
            }
            if (connection.responseCode !in 200..299) return Result.retry()
            val body = connection.inputStream.bufferedReader(Charsets.UTF_8).use { it.readText() }
            val payload = JSONObject(body)
            val updatedAt = parseTime(payload.opt("updated"))
            val age = if (updatedAt > 0L) System.currentTimeMillis() - updatedAt else Long.MAX_VALUE
            // Fail closed: never notify from a snapshot whose freshness cannot be established.
            if (age < -5 * 60_000L || age > 5 * 60_000L) return Result.retry()

            val active = payload.optJSONObject("active") ?: JSONObject()
            val cleared = payload.optJSONObject("cleared") ?: JSONObject()
            val previous = runCatching { JSONObject(prefs.getString(KEY_STATES, "{}") ?: "{}") }.getOrElse { JSONObject() }
            val next = JSONObject(previous.toString())

            for (index in 0 until monitored.length()) {
                val code = monitored.optString(index)
                if (code.isBlank()) continue
                val item = active.optJSONObject(code)
                if (item != null) {
                    val uav = truthy(item.opt("uav"))
                    val missile = truthy(item.opt("missile"))
                    val aviation = truthy(item.opt("aviation")) || truthy(item.opt("air_raid"))
                    val stale = truthy(item.opt("stale"))
                    val eventTime = parseTime(item.opt("last") ?: item.opt("since") ?: payload.opt("updated"))
                    val eventAge = if (eventTime > 0L) System.currentTimeMillis() - eventTime else Long.MAX_VALUE
                    val itemFresh = eventAge >= -5 * 60_000L && eventAge <= 6 * 60 * 60_000L
                    if (!stale && itemFresh && (uav || missile || aviation)) {
                        val state = listOf(
                            if (uav) "uav" else "",
                            if (missile) "missile" else "",
                            if (aviation) "aviation" else ""
                        ).filter { it.isNotEmpty() }.joinToString("+")
                        val oldState = previous.optString(code, "")
                        if (state != oldState) {
                            val regionName = REGION_NAMES[code] ?: code
                            val relayNames = item.optJSONArray("by")?.let { relays ->
                                (0 until relays.length()).map { relays.optString(it) }
                                    .filter { it.isNotBlank() }.take(3).joinToString(", ")
                            }.orEmpty()
                            val source = if (item.optString("source") == "official") {
                                "Канал властей по данным агрегатора"
                            } else if (relayNames.isNotBlank()) {
                                "Ретранслятор: $relayNames"
                            } else {
                                "Публичный ретранслятор"
                            }
                            val label = listOf(
                                if (uav) "опасность БПЛА" else "",
                                if (missile) "ракетная опасность" else "",
                                if (aviation) "авиационная опасность" else ""
                            ).filter { it.isNotEmpty() }.joinToString(" и ")
                            postNotification(
                                code.hashCode(),
                                "SkyWatch · $regionName",
                                "$label. Источник: $source. Сверьте сообщение с официальными каналами."
                            )
                        }
                        next.put(code, state)
                    }
                } else if (cleared.has(code)) {
                    val clearTime = parseTime(cleared.opt(code))
                    val clearAge = if (clearTime > 0L) System.currentTimeMillis() - clearTime else Long.MAX_VALUE
                    val clearFresh = clearAge >= -5 * 60_000L && clearAge <= 6 * 60 * 60_000L
                    if (clearFresh) {
                        val oldState = previous.optString(code, "")
                        if (oldState.isNotBlank() && oldState != "clear") {
                            val regionName = REGION_NAMES[code] ?: code
                            postNotification(
                                (code + "-clear").hashCode(),
                                "SkyWatch · $regionName",
                                "Агрегатор передал сообщение об отбое. Проверьте официальный канал региона."
                            )
                        }
                        next.put(code, "clear")
                    }
                }
                // No active item and no explicit clear: keep the previous state.
                // Absence of data is not an all-clear.
            }

            prefs.edit()
                .putString(KEY_STATES, next.toString())
                .putLong(KEY_API_UPDATED_AT, updatedAt)
                .apply()
            SkyWatchWidgetProvider.updateAll(applicationContext)
            Result.success()
        } catch (_: SecurityException) {
            Result.success()
        } catch (_: Exception) {
            Result.retry()
        } finally {
            connection?.disconnect()
            SkyWatchWidgetProvider.updateAll(applicationContext)
        }
    }

    private fun postNotification(id: Int, title: String, body: String) {
        if (Build.VERSION.SDK_INT >= 33 &&
            ContextCompat.checkSelfPermission(applicationContext, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
        ) return
        val notification = NotificationCompat.Builder(applicationContext, SkyWatchApplication.CHANNEL_ID)
            .setSmallIcon(R.mipmap.ic_launcher)
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(NotificationCompat.BigTextStyle().bigText(body))
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setCategory(NotificationCompat.CATEGORY_ALARM)
            .setAutoCancel(true)
            .build()
        runCatching { NotificationManagerCompat.from(applicationContext).notify(id, notification) }
    }

    private fun truthy(value: Any?): Boolean = when (value) {
        is Boolean -> value
        is Number -> value.toInt() != 0
        is String -> value.equals("true", true) || value == "1"
        else -> false
    }

    private fun parseTime(value: Any?): Long {
        if (value is Number) {
            val n = value.toLong()
            return if (n < 1_000_000_000_000L) n * 1000L else n
        }
        val text = value?.toString()?.trim().orEmpty()
        if (text.isEmpty()) return 0L
        text.toLongOrNull()?.let { return if (it < 1_000_000_000_000L) it * 1000L else it }
        return try { Instant.parse(text).toEpochMilli() } catch (_: DateTimeParseException) { try { OffsetDateTime.parse(text).toInstant().toEpochMilli() } catch (_: DateTimeParseException) { 0L } }
    }

    companion object {
        const val PREFS_NAME = "skywatch_alert_preferences"
        const val KEY_REGIONS = "monitored_regions"
        const val KEY_MONITORING_ENABLED = "monitoring_enabled"
        const val KEY_STATES = "last_alert_states"
        const val KEY_API_UPDATED_AT = "api_updated_at"
        private const val FEED_URL = "https://api.errata.page/api/alerts/?series=0"

        private val REGION_NAMES = mapOf(
            "RU-AD" to "Адыгея", "RU-ALT" to "Алтайский край", "RU-AL" to "Республика Алтай",
            "RU-AMU" to "Амурская область", "RU-ARK" to "Архангельская область", "RU-AST" to "Астраханская область",
            "RU-BA" to "Башкортостан", "RU-BEL" to "Белгородская область", "RU-BRY" to "Брянская область",
            "RU-BU" to "Бурятия", "RU-VLA" to "Владимирская область", "RU-VGG" to "Волгоградская область",
            "RU-VLG" to "Вологодская область", "RU-VOR" to "Воронежская область", "RU-DA" to "Дагестан",
            "RU-YEV" to "Еврейская автономная область", "RU-ZAB" to "Забайкальский край", "RU-IVA" to "Ивановская область",
            "RU-IN" to "Ингушетия", "RU-IRK" to "Иркутская область", "RU-KB" to "Кабардино-Балкария",
            "RU-KGD" to "Калининградская область", "RU-KL" to "Калмыкия", "RU-KLU" to "Калужская область",
            "RU-KAM" to "Камчатский край", "RU-KC" to "Карачаево-Черкесия", "RU-KR" to "Карелия",
            "RU-KEM" to "Кемеровская область", "RU-KIR" to "Кировская область", "RU-KO" to "Коми",
            "RU-KOS" to "Костромская область", "RU-KDA" to "Краснодарский край", "RU-KYA" to "Красноярский край", "UA-43" to "Крым",
            "RU-KGN" to "Курганская область", "RU-KRS" to "Курская область", "RU-LEN" to "Ленинградская область",
            "RU-LIP" to "Липецкая область", "RU-MAG" to "Магаданская область", "RU-ME" to "Марий Эл",
            "RU-MO" to "Мордовия", "RU-MOS" to "Москва", "RU-MOW" to "Московская область",
            "RU-MUR" to "Мурманская область", "RU-NEN" to "Ненецкий автономный округ", "RU-NIZ" to "Нижегородская область",
            "RU-NGR" to "Новгородская область", "RU-NVS" to "Новосибирская область", "RU-OMS" to "Омская область",
            "RU-ORE" to "Оренбургская область", "RU-ORL" to "Орловская область", "RU-PNZ" to "Пензенская область",
            "RU-PER" to "Пермский край", "RU-PRI" to "Приморский край", "RU-PSK" to "Псковская область",
            "RU-ROS" to "Ростовская область", "RU-RYA" to "Рязанская область", "RU-SAM" to "Самарская область",
            "RU-SPE" to "Санкт-Петербург", "RU-SAR" to "Саратовская область", "RU-SAK" to "Сахалинская область",
            "RU-SVE" to "Свердловская область", "RU-SE" to "Северная Осетия — Алания", "UA-40" to "Севастополь", "RU-SMO" to "Смоленская область", "RU-STA" to "Ставропольский край",
            "RU-TAM" to "Тамбовская область", "RU-TA" to "Татарстан", "RU-TVE" to "Тверская область",
            "RU-TOM" to "Томская область", "RU-TUL" to "Тульская область", "RU-TY" to "Тыва",
            "RU-TYU" to "Тюменская область", "RU-UD" to "Удмуртия", "RU-ULY" to "Ульяновская область",
            "RU-KHA" to "Хабаровский край", "RU-KK" to "Хакасия", "RU-KHM" to "Ханты-Мансийский автономный округ",
            "RU-CHE" to "Челябинская область", "RU-CE" to "Чечня", "RU-CU" to "Чувашия",
            "RU-CHU" to "Чукотский автономный округ", "RU-SA" to "Саха (Якутия)", "RU-YAN" to "Ямало-Ненецкий автономный округ",
            "RU-YAR" to "Ярославская область"
        )

        fun saveRegions(context: Context, json: String) {
            val array = runCatching { JSONArray(json) }.getOrElse { JSONArray() }
            context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                .edit().putString(KEY_REGIONS, array.toString()).apply()
            val workManager = WorkManager.getInstance(context)
            val enabled = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                .getBoolean(KEY_MONITORING_ENABLED, true)
            if (array.length() == 0 || !enabled) {
                workManager.cancelUniqueWork(PERIODIC_WORK_NAME)
                SkyWatchWidgetProvider.updateAll(context)
                return
            }
            val constraints = Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build()
            val periodic = PeriodicWorkRequestBuilder<AlertCheckWorker>(15, TimeUnit.MINUTES)
                .setConstraints(constraints)
                .build()
            workManager.enqueueUniquePeriodicWork(PERIODIC_WORK_NAME, ExistingPeriodicWorkPolicy.KEEP, periodic)
            SkyWatchWidgetProvider.updateAll(context)
            runNow(context)
        }

        fun runNow(context: Context) {
            if (!isMonitoringEnabled(context)) return
            val saved = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                .getString(KEY_REGIONS, "[]") ?: "[]"
            val array = runCatching { JSONArray(saved) }.getOrElse { JSONArray() }
            if (array.length() == 0) return
            val constraints = Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build()
            val immediate = OneTimeWorkRequestBuilder<AlertCheckWorker>().setConstraints(constraints).build()
            WorkManager.getInstance(context).enqueue(immediate)
        }

        fun isMonitoringEnabled(context: Context): Boolean =
            context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                .getBoolean(KEY_MONITORING_ENABLED, true)

        fun setMonitoringEnabled(context: Context, enabled: Boolean) {
            val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            prefs.edit().putBoolean(KEY_MONITORING_ENABLED, enabled).apply()
            val saved = prefs.getString(KEY_REGIONS, "[]") ?: "[]"
            if (enabled) saveRegions(context, saved)
            else WorkManager.getInstance(context).cancelUniqueWork(PERIODIC_WORK_NAME)
            SkyWatchWidgetProvider.updateAll(context)
        }

        fun ensureScheduled(context: Context) {
            val saved = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                .getString(KEY_REGIONS, "[]") ?: "[]"
            val array = runCatching { JSONArray(saved) }.getOrElse { JSONArray() }
            if (array.length() > 0) saveRegions(context, saved)
        }

        private const val PERIODIC_WORK_NAME = "skywatch-regional-alert-poll"
    }
}
