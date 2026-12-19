import { useEffect, useRef } from 'react'
import { App } from '@capacitor/app'
import { Browser } from '@capacitor/browser'
import { Capacitor } from '@capacitor/core'
import type { PluginListenerHandle } from '@capacitor/core'

export interface NativeAppOptions {
  /** Optional override; return true when consumed. Open dialogs are handled by default. */
  onBackButton?: () => boolean
  /** Stop active recitation when the native app leaves the foreground. */
  onPause?: () => void
  onResume?: () => void
  /** Errors fall back to console diagnostics when omitted or after unmount. */
  onError?: (error: unknown) => void
}

/** Mount once at the app root. No-op in web browsers; never clears stored progress. */
export function useNativeApp(options: NativeAppOptions = {}): void {
  const callbacks = useRef(options)
  useEffect(() => { callbacks.current = options }, [options])

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return
    let disposed = false
    const listeners: PluginListenerHandle[] = []
    const report = (error: unknown) => {
      if (!disposed && callbacks.current.onError) callbacks.current.onError(error)
      else console.error('[Bidayah native]', error)
    }
    const retain = async (listener: Promise<PluginListenerHandle>) => {
      try {
        const handle = await listener
        if (disposed) await handle.remove()
        else listeners.push(handle)
      } catch (error) {
        report(error)
      }
    }

    void retain(App.addListener('appStateChange', ({ isActive }) => {
      try {
        if (isActive) callbacks.current.onResume?.()
        else callbacks.current.onPause?.()
      } catch (error) {
        report(error)
      }
    }))
    if (Capacitor.getPlatform() === 'android') {
      void retain(App.addListener('backButton', ({ canGoBack }) => {
        try {
          if (callbacks.current.onBackButton?.()) return
          const dialogs = document.querySelectorAll<HTMLDialogElement>('dialog[open]')
          const dialog = dialogs.item(dialogs.length - 1)
          if (dialog) {
            dialog.dispatchEvent(new Event('cancel', { cancelable: true }))
            return
          }
          if (canGoBack) window.history.back()
          else void App.minimizeApp().catch(report)
        } catch (error) {
          report(error)
        }
      }))
    }
    const openExternal = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href]') : null
      if (!link || link.hasAttribute('download')) return
      const url = new URL(link.href, window.location.href)
      if (url.origin === window.location.origin || !['https:', 'http:'].includes(url.protocol)) return
      event.preventDefault()
      if (url.protocol !== 'https:') {
        report(new Error('External links must use HTTPS.'))
        return
      }
      void Browser.open({ url: url.href }).catch(report)
    }
    document.addEventListener('click', openExternal)
    return () => {
      disposed = true
      document.removeEventListener('click', openExternal)
      for (const listener of listeners) void listener.remove().catch(report)
    }
  }, [])
}
