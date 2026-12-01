package com.printelyx.mobile

import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint.fabricEnabled
import com.facebook.react.defaults.DefaultReactActivityDelegate

class MainActivity : ReactActivity() {

  /**
   * Returns the name of the main component registered from JS. This is the
   * value used in `AppRegistry.registerComponent` in index.js.
   */
  override fun getMainComponentName(): String = "Printelyx"

  /**
   * Returns the instance of the [ReactActivityDelegate]. The new architecture
   * (Fabric) is enabled project-wide via gradle.properties.
   */
  override fun createReactActivityDelegate(): ReactActivityDelegate =
      DefaultReactActivityDelegate(this, mainComponentName, fabricEnabled)
}
