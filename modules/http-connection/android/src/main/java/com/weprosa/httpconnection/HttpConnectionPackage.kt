package com.weprosa.httpconnection

import android.content.Context
import expo.modules.core.interfaces.ApplicationLifecycleListener
import expo.modules.core.interfaces.Package

// O autolinking do Expo encontra esta classe pelo sufixo "Package" no nome do arquivo.
class HttpConnectionPackage : Package {
  override fun createApplicationLifecycleListeners(context: Context): List<ApplicationLifecycleListener> =
    listOf(HttpConnectionLifecycleListener())
}
