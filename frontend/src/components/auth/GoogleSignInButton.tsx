import { useEffect, useRef, useState } from 'react'
import { GOOGLE_CLIENT_ID } from '@/utils/constants'
import { cn } from '@/lib/cn'

/* Minimal typings for Google Identity Services (https://accounts.google.com/gsi/client). */
interface GoogleCredentialResponse {
  credential: string
}
interface GoogleAccountsId {
  initialize(options: {
    client_id: string
    callback: (response: GoogleCredentialResponse) => void
    ux_mode?: 'popup' | 'redirect'
    auto_select?: boolean
    cancel_on_tap_outside?: boolean
  }): void
  renderButton(
    parent: HTMLElement,
    options: {
      type?: 'standard' | 'icon'
      theme?: 'outline' | 'filled_blue' | 'filled_black'
      size?: 'large' | 'medium' | 'small'
      text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin'
      shape?: 'rectangular' | 'pill' | 'circle' | 'square'
      logo_alignment?: 'left' | 'center'
      width?: number
    }
  ): void
}
declare global {
  interface Window {
    google?: { accounts: { id: GoogleAccountsId } }
  }
}

const GSI_SRC = 'https://accounts.google.com/gsi/client'
let gsiPromise: Promise<GoogleAccountsId> | null = null

/** Loads Google's script once per page and resolves with google.accounts.id. */
function loadGoogleIdentity(): Promise<GoogleAccountsId> {
  if (window.google?.accounts?.id) return Promise.resolve(window.google.accounts.id)
  if (!gsiPromise) {
    gsiPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script')
      script.src = GSI_SRC
      script.async = true
      script.defer = true
      script.onload = () =>
        window.google?.accounts?.id ? resolve(window.google.accounts.id) : reject(new Error('Google script did not load'))
      script.onerror = () => {
        gsiPromise = null
        script.remove()
        reject(new Error('Could not reach Google'))
      }
      document.head.appendChild(script)
    })
  }
  return gsiPromise
}

interface Props {
  /** Called with Google's ID token once the user picks an account. */
  onCredential: (credential: string) => void
  label?: string
}

/** Google's "G" mark, which Google's branding rules require on sign-in buttons. */
function GoogleLogo() {
  return (
    <svg viewBox="0 0 48 48" className="h-5 w-5 shrink-0" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  )
}

/** Height of the visible button, and of Google's "large" button it covers. */
const BUTTON_HEIGHT = 44
const GSI_HEIGHT = 40
const GSI_MAX_WIDTH = 400

/**
 * A simple "Continue with Google" button in the app's own style.
 *
 * Google only issues ID tokens through its own button (an iframe that cannot
 * be styled), so that button is rendered invisibly on top of ours and
 * stretched to the same size: the user sees our button, the click goes to
 * Google, and sign-in stays Google's secure popup flow. Nothing renders when
 * VITE_GOOGLE_CLIENT_ID is not set.
 */
export function GoogleSignInButton({ onCredential, label = 'Continue with Google' }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const container = useRef<HTMLDivElement>(null)
  const callback = useRef(onCredential)
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const [scaleX, setScaleX] = useState(1)

  useEffect(() => {
    callback.current = onCredential
  }, [onCredential])

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return
    let cancelled = false
    let observer: ResizeObserver | undefined

    loadGoogleIdentity()
      .then((gsi) => {
        const el = container.current
        const outer = box.current
        if (cancelled || !el || !outer) return
        gsi.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: (res) => callback.current(res.credential),
          ux_mode: 'popup',
          cancel_on_tap_outside: true,
        })
        const width = Math.min(GSI_MAX_WIDTH, Math.max(200, Math.floor(outer.getBoundingClientRect().width)))
        el.replaceChildren()
        gsi.renderButton(el, { type: 'standard', theme: 'outline', size: 'large', text: 'continue_with', width })

        // Keep Google's (invisible) button covering ours as the layout resizes.
        const fit = () => setScaleX(outer.getBoundingClientRect().width / width)
        fit()
        observer = new ResizeObserver(fit)
        observer.observe(outer)
        setReady(true)
      })
      .catch(() => !cancelled && setFailed(true))

    return () => {
      cancelled = true
      observer?.disconnect()
    }
  }, [])

  if (!GOOGLE_CLIENT_ID) return null

  return (
    <div>
      <div ref={box} className="group relative w-full" style={{ height: BUTTON_HEIGHT }}>
        {/* What the user sees */}
        <div
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute inset-0 flex items-center justify-center gap-3 rounded-lg border border-[var(--border-color)]',
            'bg-[var(--bg-primary)] text-sm font-medium text-[var(--text-primary)] transition-colors',
            'group-hover:bg-[var(--bg-tertiary)] group-focus-within:ring-2 group-focus-within:ring-brand-primary',
            !ready && 'opacity-60'
          )}
        >
          <GoogleLogo />
          {label}
        </div>
        {/* Google's real button, invisible and stretched over ours */}
        <div
          ref={container}
          className="absolute left-0 top-0 z-10 overflow-hidden opacity-0"
          style={{
            transform: `scale(${scaleX}, ${BUTTON_HEIGHT / GSI_HEIGHT})`,
            transformOrigin: 'top left',
          }}
        />
      </div>
      {failed && (
        <p className="mt-2 text-center text-xs text-[var(--text-tertiary)]">
          Google sign-in could not load. Check your connection or use your e-mail and password.
        </p>
      )}
    </div>
  )
}

/** "or" divider shown between the password form and the Google button. */
export function AuthDivider({ label = 'or' }: { label?: string }) {
  if (!GOOGLE_CLIENT_ID) return null
  return (
    <div className="my-6 flex items-center gap-3 text-xs uppercase tracking-wide text-[var(--text-tertiary)]">
      <span className="h-px flex-1 bg-[var(--border-color)]" />
      {label}
      <span className="h-px flex-1 bg-[var(--border-color)]" />
    </div>
  )
}
