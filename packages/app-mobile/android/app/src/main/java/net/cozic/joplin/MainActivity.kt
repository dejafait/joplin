package net.cozic.joplin
import expo.modules.ReactActivityDelegateWrapper

import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint.fabricEnabled
import com.facebook.react.defaults.DefaultReactActivityDelegate

import android.os.Build
import android.os.Bundle
import android.view.View
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat

class MainActivity : ReactActivity() {
  private var compensateImeOverlap = false
  private var refreshImePadding: (() -> Unit)? = null

  fun setImeOverlapCompensation(enabled: Boolean) {
    compensateImeOverlap = enabled
    refreshImePadding?.invoke()
  }

  /**
   * Returns the name of the main component registered from JavaScript. This is used to schedule
   * rendering of the component.
   */
  override fun getMainComponentName(): String = "main"

  /**
   * Returns the instance of the [ReactActivityDelegate]. We use [DefaultReactActivityDelegate]
   * which allows you to enable New Architecture with a single boolean flags [fabricEnabled]
   */
  override fun createReactActivityDelegate(): ReactActivityDelegate =
      ReactActivityDelegateWrapper(this, BuildConfig.IS_NEW_ARCHITECTURE_ENABLED, DefaultReactActivityDelegate(this, mainComponentName, fabricEnabled))

  /**
   * This is a workaround to fix the upstream issue https://github.com/facebook/react-native/issues/49759#issuecomment-2918934967
   */
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    
    if (Build.VERSION.SDK_INT >= 35) {
        val rootView = findViewById<View>(android.R.id.content)
        ViewCompat.setOnApplyWindowInsetsListener(rootView) { _, insets ->
          val innerPadding = insets.getInsets(WindowInsetsCompat.Type.ime())
          rootView.setPadding(
            innerPadding.left,
            innerPadding.top,
            innerPadding.right,
            innerPadding.bottom
          )
          insets
      }
    } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
      avoidOverlappingIme()
    }
  }

  @android.annotation.TargetApi(Build.VERSION_CODES.R)
  private fun avoidOverlappingIme() {
    val root = findViewById<View>(android.R.id.content)
    val initialBottomPadding = root.paddingBottom
    val location = IntArray(2)
    var imeBottom = 0

    fun applyOverlap() {
      root.getLocationOnScreen(location)
      val windowBottom = windowManager.currentWindowMetrics.bounds.bottom
      val imeTop = windowBottom - imeBottom
      // Some windows already resize for the IME. Pad only the part that still overlaps.
      val overlap = if (compensateImeOverlap && imeBottom > 0) {
        (location[1] + root.height - imeTop).coerceIn(0, imeBottom)
      } else {
        0
      }
      val padding = initialBottomPadding + overlap
      if (root.paddingBottom != padding) {
        root.setPadding(root.paddingLeft, root.paddingTop, root.paddingRight, padding)
      }
    }

    refreshImePadding = ::applyOverlap
    root.addOnLayoutChangeListener { _, _, _, _, _, _, _, _, _ -> applyOverlap() }
    ViewCompat.setOnApplyWindowInsetsListener(root) { _, insets ->
      imeBottom = insets.getInsets(WindowInsetsCompat.Type.ime()).bottom
      applyOverlap()
      insets
    }
    ViewCompat.requestApplyInsets(root)
  }
}
