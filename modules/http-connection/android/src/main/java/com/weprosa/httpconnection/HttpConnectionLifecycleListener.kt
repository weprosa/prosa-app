package com.weprosa.httpconnection

import android.app.Application
import com.facebook.react.modules.network.OkHttpClientProvider
import expo.modules.core.interfaces.ApplicationLifecycleListener
import java.util.concurrent.TimeUnit
import okhttp3.ConnectionPool

private const val MAX_IDLE_CONNECTIONS = 5
private const val KEEP_ALIVE_MINUTES = 2L
private const val PING_INTERVAL_SECONDS = 20L

/**
 * Evita que o app reaproveite uma conexão HTTP/2 que já morreu (docs/adr/0020).
 *
 * Em release, roda antes de existir qualquer cliente HTTP. Em debug, o expo-dev-launcher cria antes o
 * cliente compartilhado: ali o WebSocket fica sem ping, mas fetch e imagens usam esta fábrica.
 */
class HttpConnectionLifecycleListener : ApplicationLifecycleListener {
  override fun onCreate(application: Application) {
    val connectionPool =
      ConnectionPool(MAX_IDLE_CONNECTIONS, KEEP_ALIVE_MINUTES, TimeUnit.MINUTES)

    // Sem Cache em disco: esta fábrica também atende o expo-image, e foto protegida não pode ser
    // gravada no aparelho.
    OkHttpClientProvider.setOkHttpClientFactory {
      OkHttpClientProvider.createClientBuilder()
        .connectionPool(connectionPool)
        .pingInterval(PING_INTERVAL_SECONDS, TimeUnit.SECONDS)
        .build()
    }

    application.registerActivityLifecycleCallbacks(IdleConnectionEvictor(connectionPool))
  }
}
