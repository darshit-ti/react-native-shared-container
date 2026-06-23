package com.technoidentity.shared.container

import android.content.ContentProvider
import android.content.ContentValues
import android.database.Cursor
import android.database.MatrixCursor
import android.net.Uri

/**
 * Cross-app key/value store. Backed by a private SharedPreferences file, but exposed to
 * sibling apps (signed with the same key) through this exported, signature-protected provider.
 *
 *   content://<applicationId>.sharedsession/kv/<key>
 */
class SharedSessionProvider : ContentProvider() {

  private fun prefs() = context!!.getSharedPreferences(PREFS_NAME, 0)

  override fun onCreate(): Boolean = true

  // content://<authority>/kv/<key>
  override fun query(
    uri: Uri,
    projection: Array<out String>?,
    selection: String?,
    selectionArgs: Array<out String>?,
    sortOrder: String?,
  ): Cursor {
    val cursor = MatrixCursor(arrayOf("value"))
    val key = uri.lastPathSegment
    if (key != null && key != "kv") {
      prefs().getString(key, null)?.let { cursor.addRow(arrayOf(it)) }
    }
    return cursor
  }

  override fun insert(uri: Uri, values: ContentValues?): Uri? {
    val key = values?.getAsString("key") ?: return null
    val value = values.getAsString("value")
    prefs().edit().putString(key, value).apply()
    return uri
  }

  override fun delete(uri: Uri, selection: String?, selectionArgs: Array<out String>?): Int {
    val key = uri.lastPathSegment ?: return 0
    if (key == "kv") return 0
    prefs().edit().remove(key).apply()
    return 1
  }

  override fun update(
    uri: Uri,
    values: ContentValues?,
    selection: String?,
    selectionArgs: Array<out String>?,
  ): Int = 0

  override fun getType(uri: Uri): String? = null

  companion object {
    private const val PREFS_NAME = "shared_session_store"
  }
}
