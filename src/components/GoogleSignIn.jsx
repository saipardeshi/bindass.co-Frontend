import { GoogleLogin, GoogleOAuthProvider } from '@react-oauth/google'
import { GOOGLE_CLIENT_ID } from '../utils/googleConfig'

/**
 * Google's own "Sign in with Google" button. Loaded lazily, so Google's script is only fetched on the sign-in page.
 * It hands back a Google ID token ("credential"); the server checks it and answers with our own token.
 */
export default function GoogleSignIn({ onCredential, onError }) {
  return (
    <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID} onScriptLoadError={() => onError?.()}>
      <div className="flex justify-center">
        <GoogleLogin
          onSuccess={(res) => (res?.credential ? onCredential(res.credential) : onError?.())}
          onError={() => onError?.()}
          theme="filled_black"
          size="large"
          shape="rectangular"
          text="continue_with"
          width="320"
        />
      </div>
    </GoogleOAuthProvider>
  )
}
