/**
 * Adds a Content-Security-Policy <meta> tag to the production build.
 *
 * App Platform static sites can't set response headers, so the policy ships in index.html. It
 * only allows scripts from the site itself, which blocks injected inline scripts and
 * `javascript:` links, and lets the app connect only to its own origin. Styles allow
 * 'unsafe-inline' because PrimeVue's theme injects <style> tags and Leaflet positions the map with
 * inline styles. It's build-only so Vite's dev server (HMR, error overlay) keeps working.
 *
 * If you add a third-party script, font, image host or API, add its origin here.
 */
import type { Plugin } from 'vite'

export const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ')

export function cspPlugin(policy = CONTENT_SECURITY_POLICY): Plugin {
  return {
    name: 'atlas-csp',
    apply: 'build',
    transformIndexHtml: () => [
      { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: policy }, injectTo: 'head-prepend' },
    ],
  }
}
