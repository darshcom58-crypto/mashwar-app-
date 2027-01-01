package com.mashwarak.startio

import android.view.Gravity
import android.view.View
import android.widget.FrameLayout
import com.facebook.react.bridge.Arguments
import com.facebook.react.uimanager.SimpleViewManager
import com.facebook.react.uimanager.ThemedReactContext
import com.facebook.react.uimanager.events.RCTEventEmitter
import com.facebook.react.common.MapBuilder
import com.startapp.sdk.ads.banner.Banner
import com.startapp.sdk.ads.banner.BannerListener

class StartIoBannerViewManager : SimpleViewManager<FrameLayout>() {
  override fun getName(): String = "StartIoBanner"

  override fun createViewInstance(context: ThemedReactContext): FrameLayout {
    val container = FrameLayout(context)
    container.layoutParams = FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, dp(context, 50))
    container.visibility = View.GONE
    try {
      val banner = Banner(context, object : BannerListener {
        override fun onReceiveAd(view: View) {
          container.post {
            container.visibility = View.VISIBLE
            emit(context, container, "topAdLoaded")
          }
        }
        override fun onFailedToReceiveAd(view: View) {
          container.post {
            container.visibility = View.GONE
            emit(context, container, "topAdFailed")
          }
        }
        override fun onImpression(view: View) = Unit
        override fun onClick(view: View) = Unit
      })
      val params = FrameLayout.LayoutParams(FrameLayout.LayoutParams.WRAP_CONTENT, FrameLayout.LayoutParams.WRAP_CONTENT, Gravity.CENTER)
      container.addView(banner, params)
    } catch (_: Throwable) {
      container.visibility = View.GONE
      emit(context, container, "topAdFailed")
    }
    return container
  }

  override fun getExportedCustomDirectEventTypeConstants(): MutableMap<String, Any> = MapBuilder.builder<String, Any>()
    .put("topAdLoaded", MapBuilder.of("registrationName", "onAdLoaded"))
    .put("topAdFailed", MapBuilder.of("registrationName", "onAdFailed"))
    .build()

  private fun emit(context: ThemedReactContext, view: View, event: String) {
    try {
      context.getJSModule(RCTEventEmitter::class.java).receiveEvent(view.id, event, Arguments.createMap())
    } catch (_: Throwable) { }
  }

  private fun dp(context: ThemedReactContext, value: Int): Int = (value * context.resources.displayMetrics.density).toInt()
}
