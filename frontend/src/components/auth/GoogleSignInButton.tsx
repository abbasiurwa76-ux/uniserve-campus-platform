import { useEffect, useRef, useState } from 'react'
import { useTheme } from '@/hooks/useTheme'
import { GOOGLE_CLIENT_ID } from '@/utils/constants'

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
  text?: 'continue_with' | 'signup_with' | 'signin_with'
}

/**
 * Google's own "Continue with Google" button. Google renders it inside an
 * iframe, so it follows Google's branding rules and works with the account
 * chooser popup. Nothing renders when VITE_GOOGLE_CLIENT_ID is not set.
 */
export function GoogleSignInButton({ onCredential, text = 'continue_with' }: Props) {
  const container = useRef<HTMLDivElement>(null)
  const callback = useRef(onCredential)
  const { resolvedTheme } = useTheme()
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    callback.current = onCredential
  }, [onCredential])

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return
    let cancelled = false
    loadGoogleIdentity()
      .then((gsi) => {
        const el = container.current
        if (cancelled || !el) return
        gsi.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: (res) => callback.current(res.credential),
          ux_mode: 'popup',
          cancel_on_tap_outside: true,
        })
        el.replaceChildren()
        gsi.renderButton(el, {
          type: 'standard',
          theme: resolvedTheme === 'dark' ? 'filled_black' : 'outline',
          size: 'large',
          text,
          shape: 'rectangular',
          logo_alignment: 'center',
          width: Math.min(400, Math.max(200, Math.floor(el.getBoundingClientRect().width))),
        })
      })
      .catch(() => !cancelled && setFailed(true))
    return () => {
      cancelled = true
    }
  }, [resolvedTheme, text])

  if (!GOOGLE_CLIENT_ID) return null

  return (
    <div>
      <div ref={container} className="flex min-h-[44px] w-full justify-center" />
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
