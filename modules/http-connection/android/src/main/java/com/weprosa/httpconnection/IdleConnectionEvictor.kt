package com.weprosa.httpconnection

import android.app.Activity
import android.app.Application
import android.os.Bundle
import android.util.Log
import java.util.concurrent.Executors
import okhttp3.ConnectionPool

private const val TAG = "HttpConnection"

/**
 * Fecha as conexões ociosas quando o app vai para segundo plano e quando volta.
 *
 * O OkHttp mede a ociosidade com System.nanoTime(), que para enquanto o aparelho dorme: ao acordar,
 * uma conexão antiga ainda parece recente. Conexões em uso não são afetadas.
 */
internal class IdleConnectionEvictor(private val connectionPool: ConnectionPool) :
  Application.ActivityLifecycleCallbacks {

  // Fechar um socket TLS escreve na rede, o que é proibido na thread principal.
  private val executor = Executors.newSingleThreadExecutor()

  // Só é lido e alterado na thread principal. Ao recriar a Activity (rotação, idioma), passa por
  // zero e volta a um: o único efeito é fechar conexões ociosas uma vez a mais.
  private var startedActivities = 0

  override fun onActivityStarted(activity: Activity) {
    startedActivities += 1
    if (startedActivities == 1) evictIdleConnections()
  }

  override fun onActivityStopped(activity: Activity) {
    startedActivities -= 1
    if (startedActivities == 0) evictIdleConnections()
  }

  private fun evictIdleConnections() {
    executor.execute {
      // O OkHttp relança RuntimeException e AssertionError ao fechar o socket. Uma falha aqui não
      // pode derrubar o app: o ping e o prazo de ociosidade continuam valendo.
      runCatching { connectionPool.evictAll() }
        .onFailure { Log.w(TAG, "Falha ao fechar conexões ociosas", it) }
    }
  }

  override fun onActivityCreated(activity: Activity, savedInstanceState: Bundle?) = Unit

  override fun onActivityResumed(activity: Activity) = Unit

  override fun onActivityPaused(activity: Activity) = Unit

  override fun onActivitySaveInstanceState(activity: Activity, outState: Bundle) = Unit

  override fun onActivityDestroyed(activity: Activity) = Unit
}
