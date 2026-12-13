package com.skywatch.app

import android.os.Build
import android.service.quicksettings.Tile
import android.service.quicksettings.TileService

class MonitoringTileService : TileService() {
    override fun onStartListening() {
        super.onStartListening()
        updateTileState()
    }

    override fun onClick() {
        super.onClick()
        val enabled = !AlertCheckWorker.isMonitoringEnabled(this)
        AlertCheckWorker.setMonitoringEnabled(this, enabled)
        updateTileState()
    }

    private fun updateTileState() {
        val tile = qsTile ?: return
        val enabled = AlertCheckWorker.isMonitoringEnabled(this)
        tile.state = if (enabled) Tile.STATE_ACTIVE else Tile.STATE_INACTIVE
        tile.label = "SkyWatch"
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            tile.contentDescription = if (enabled) {
                "Фоновый мониторинг включён"
            } else {
                "Фоновый мониторинг выключен"
            }
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            tile.subtitle = if (enabled) "Мониторинг включён" else "Мониторинг выключен"
        }
        tile.updateTile()
    }
}
