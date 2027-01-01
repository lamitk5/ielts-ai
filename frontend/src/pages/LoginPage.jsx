import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import Button from '../components/common/Button'
import AuthCinematicShell from '../components/auth/AuthCinematicShell'
import PasswordFlashlightField from '../components/auth/PasswordFlashlightField'
import { useAuth } from '../features/auth/AuthProvider'
import { AUTH_PAUSED } from '../features/auth/authConfig'
import { useOptionalPreferences } from '../features/preferences/PreferenceProvider'

function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { login } = useAuth()
  const preferenceContext = useOptionalPreferences()
  const translate = preferenceContext?.translate ?? ((_key, fallback) => fallback)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  if (AUTH_PAUSED) {
    return (
      <AuthCinematicShell labelledBy="login-title">
        {() => (
          <div className="auth-card auth-card-login">
            <p className="eyebrow">LUMEN IELTS · CHẾ ĐỘ KHÁCH</p>
            <h1 id="login-title" className="font-display">Đăng nhập tạm dừng</h1>
            <p className="foundation-copy">
              Tính năng đăng nhập và đăng ký đang được tạm dừng. Bạn có thể luyện tập toàn bộ kho đề ngay không cần tài khoản.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', marginTop: '1rem' }}>
              <Link to="/practice" className="button button-primary button-lg">Vào kho đề ngay</Link>
              <Link to="/" className="button button-secondary button-lg">Về trang chủ</Link>
            </div>
          </div>
        )}
      </AuthCinematicShell>
    )
  }

  async function handleSubmit(event, isLampOn) {
    event.preventDefault()
    if (!isLampOn) return
    setError('')
    setIsSubmitting(true)
    try {
      await login({ email, password })
      navigate(location.state?.from ?? '/', { replace: true })
    } catch (submissionError) {
      setError(submissionError.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthCinematicShell labelledBy="login-title">
      {({ isLampOn }) => <div className="auth-card auth-card-login">
        <p className="eyebrow">LUMEN IELTS · AI TUTOR</p>
        <h1 id="login-title" className="font-display">{translate('login', 'Đăng nhập')}</h1>
        <p className="foundation-copy">{translate('loginCopy', 'Tiếp tục lộ trình bốn kỹ năng và xem tiến bộ của bạn.')}</p>
        <form className="auth-form auth-form-login" aria-describedby={!isLampOn ? 'auth-lamp-lock-message' : undefined} onSubmit={(event) => handleSubmit(event, isLampOn)}>
          <fieldset disabled={!isLampOn}>
            <label htmlFor="login-email">Email</label>
            <input id="login-email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
          <PasswordFlashlightField
            id="login-password"
            label={translate('password', 'Mật khẩu')}
            showLabel={translate('showPassword', 'Hiện')}
            hideLabel={translate('hidePassword', 'Ẩn')}
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            disabled={!isLampOn}
          />
          {error ? <p className="auth-error" role="alert">{error}</p> : null}
          <Button type="submit" variant="primary" size="lg" disabled={!isLampOn || isSubmitting}>
            {isSubmitting ? 'Đang xử lý…' : translate('login', 'Đăng nhập')}
          </Button>
          </fieldset>
        </form>
        <p className="auth-footer-copy">{translate('noAccount', 'Chưa có tài khoản?')} <Link to="/register">{translate('createAccount', 'Tạo tài khoản')}</Link></p>
        <p className="auth-reset-link"><Link to="/forgot-password">Quên mật khẩu?</Link></p>
      </div>}
    </AuthCinematicShell>
  )
}

export default LoginPage
