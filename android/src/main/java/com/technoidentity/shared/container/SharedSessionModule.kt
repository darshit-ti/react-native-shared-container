package com.technoidentity.shared.container

import android.content.ContentValues
import android.net.Uri
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.ReadableArray

class SharedSessionModule(private val reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext) {

  // The sibling apps that participate in the shared session, declared at runtime via
  // configure(). The running app's own id is always part of the set (see authorities()),
  // so consumers only list the *other* apps.
  @Volatile
  private var peerAppIds: List<String> = emptyList()

  override fun getName(): String = "SharedSession"

  override fun getConstants(): Map<String, Any> =
    mapOf("appId" to reactContext.packageName)

  // Per-app private store (NOT shared across apps).
  private val localPrefs by lazy {
    reactContext.getSharedPreferences("shared_session_local", 0)
  }

  // Register the sibling apps that share the `shared` scope. The `appGroupId` argument is
  // iOS-only and ignored here.
  @ReactMethod
  fun configure(peerAppIds: ReadableArray, appGroupId: String?, promise: Promise) {
    this.peerAppIds = (0 until peerAppIds.size()).mapNotNull { peerAppIds.getString(it) }
    promise.resolve(true)
  }

  // Authorities of every sibling app's ContentProvider. "self" is included on purpose:
  // we read/write our own provider through the resolver too, so all installed siblings
  // converge on the same value. Unreachable peers (not installed) are skipped safely.
  private fun authorities(): List<String> =
    (peerAppIds + reactContext.packageName).distinct().map { "$it.sharedsession" }

  private fun kvUri(authority: String, key: String? = null): Uri {
    val builder = Uri.Builder().scheme("content").authority(authority).appendPath("kv")
    if (key != null) builder.appendPath(key)
    return builder.build()
  }

  @ReactMethod
  fun getItem(scope: String, key: String, promise: Promise) {
    try {
      if (scope == "local") {
        promise.resolve(localPrefs.getString(key, null))
        return
      }
      for (authority in authorities()) {
        val value = readFrom(authority, key)
        if (value != null) {
          promise.resolve(value)
          return
        }
      }
      promise.resolve(null)
    } catch (e: Exception) {
      promise.reject("shared_session_get", e)
    }
  }

  private fun readFrom(authority: String, key: String): String? = try {
    reactContext.contentResolver.query(kvUri(authority, key), null, null, null, null)?.use { c ->
      if (c.moveToFirst()) c.getString(0) else null
    }
  } catch (e: Exception) {
    // Peer app not installed yet, or permission not granted — treat as "no value here".
    null
  }

  @ReactMethod
  fun setItem(scope: String, key: String, value: String, promise: Promise) {
    try {
      if (scope == "local") {
        localPrefs.edit().putString(key, value).apply()
        promise.resolve(true)
        return
      }
      val values = ContentValues().apply {
        put("key", key)
        put("value", value)
      }
      for (authority in authorities()) {
        try {
          reactContext.contentResolver.insert(kvUri(authority), values)
        } catch (_: Exception) {
          // sibling not installed — ignore
        }
      }
      promise.resolve(true)
    } catch (e: Exception) {
      promise.reject("shared_session_set", e)
    }
  }

  @ReactMethod
  fun removeItem(scope: String, key: String, promise: Promise) {
    try {
      if (scope == "local") {
        localPrefs.edit().remove(key).apply()
        promise.resolve(true)
        return
      }
      for (authority in authorities()) {
        try {
          reactContext.contentResolver.delete(kvUri(authority, key), null, null)
        } catch (_: Exception) {
          // sibling not installed — ignore
        }
      }
      promise.resolve(true)
    } catch (e: Exception) {
      promise.reject("shared_session_remove", e)
    }
  }
}
