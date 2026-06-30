import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { FiMapPin, FiEye, FiEyeOff, FiCheckCircle } from 'react-icons/fi'
import api from '../utils/api'
import toast from 'react-hot-toast'

const STEPS = ['School Info', 'Coordinator', 'Account']

// ✅ Defined ONCE, outside the component — stable identity across renders
function Field({ label, name, type = 'text', placeholder, value, onChange, error, children }) {
  return (
    <div className="form-group">
      <label className="form-label">{label}</label>
      {children || (
        <input type={type} className="form-input" placeholder={placeholder} value={value} onChange={onChange} />
      )}
      {error && <div className="form-error">{error}</div>}
    </div>
  )
}

export default function RegisterPage() {
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const [loading, setLoading] = useState(false)
  const [showPass, setShowPass] = useState(false)
  const [done, setDone] = useState(false)
  const [form, setForm] = useState({
    schoolName: '', address: '', city: '', principalName: '',
    coordinatorName: '', phone: '',
    email: '', password: '', confirmPassword: '',
  })
  const [errors, setErrors] = useState({})

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }))

  const validateStep = () => {
    const e = {}
    if (step === 0) {
      if (!form.schoolName) e.schoolName = 'School name is required'
      if (!form.city) e.city = 'City is required'
    }
    if (step === 1) {
      if (!form.coordinatorName) e.coordinatorName = 'Name is required'
      if (!form.phone) e.phone = 'Phone is required'
    }
    if (step === 2) {
      if (!form.email || !/\S+@\S+\.\S+/.test(form.email)) e.email = 'Valid email required'
      if (!form.password || form.password.length < 8) e.password = 'Min 8 characters'
      if (form.password !== form.confirmPassword) e.confirmPassword = 'Passwords do not match'
    }
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const next = () => { if (validateStep()) setStep(s => s + 1) }
  const back = () => setStep(s => s - 1)

  const handleSubmit = async () => {
    if (!validateStep()) return
    setLoading(true)
    try {
      const { data } = await api.post('/auth/register-school', form)
      localStorage.setItem('token', data.data.token)
      localStorage.setItem('user', JSON.stringify(data.data.user))
      setDone(true)
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed')
    } finally {
      setLoading(false)
    }
  }

  if (done) {
    return (
      <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #f0fdf4, #ecfdf5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
        <div className="card" style={{ maxWidth: 400, width: '100%', padding: '48px 36px', textAlign: 'center' }}>
          <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'var(--emerald-100)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px' }}>
            <FiCheckCircle size={32} color="var(--emerald-600)" />
          </div>
          <h2 style={{ fontSize: 22, fontWeight: 800, marginBottom: 8 }}>Registration Complete!</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14, marginBottom: 28, lineHeight: 1.6 }}>
            Your school has been registered. You can now browse available playground slots and submit booking requests.
          </p>
          <button className="btn btn-primary" style={{ width: '100%' }} onClick={() => navigate('/school')}>
            Go to Dashboard
          </button>
        </div>
      </div>
    )
  }

  const F = ({ label, name, type = 'text', placeholder, children }) => (
    <div className="form-group">
      <label className="form-label">{label}</label>
      {children || (
        <input type={type} className="form-input" placeholder={placeholder} value={form[name]} onChange={set(name)} />
      )}
      {errors[name] && <div className="form-error">{errors[name]}</div>}
    </div>
  )

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #f0fdf4, #ecfdf5, #f0f9ff)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <div style={{ width: '100%', maxWidth: 480 }}>
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <div style={{ width: 44, height: 44, borderRadius: 12, background: 'var(--emerald-600)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 10px' }}>
            <FiMapPin size={20} color="white" />
          </div>
          <h1 style={{ fontSize: 18, fontWeight: 800 }}>Register Your School</h1>
        </div>

        {/* Step Indicator */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 0, marginBottom: 28 }}>
          {STEPS.map((s, i) => (
            <div key={s} style={{ display: 'flex', alignItems: 'center', flex: 1 }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%' }}>
                <div style={{
                  width: 28, height: 28, borderRadius: '50%',
                  background: i <= step ? 'var(--emerald-600)' : 'var(--slate-200)',
                  color: i <= step ? 'white' : 'var(--text-tertiary)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 12, fontWeight: 700,
                  transition: 'all 0.3s',
                }}>
                  {i < step ? '✓' : i + 1}
                </div>
                <span style={{ fontSize: 11, color: i <= step ? 'var(--emerald-700)' : 'var(--text-tertiary)', marginTop: 4, fontWeight: i === step ? 700 : 400 }}>{s}</span>
              </div>
              {i < STEPS.length - 1 && (
                <div style={{ height: 2, flex: 1, marginTop: -14, background: i < step ? 'var(--emerald-500)' : 'var(--slate-200)', transition: 'background 0.3s' }} />
              )}
            </div>
          ))}
        </div>

        <div className="card" style={{ padding: '28px 32px' }}>
          {step === 0 && (
            <>
              <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 20 }}>School Information</h3>
              <Field label="School Name *" name="schoolName" placeholder="e.g. Bright Future School"
                value={form.schoolName} onChange={set('schoolName')} error={errors.schoolName} />
              <Field label="City *" name="city" placeholder="e.g. Chennai"
                value={form.city} onChange={set('city')} error={errors.city} />
              <Field label="Address" name="address" placeholder="Street address"
                value={form.address} onChange={set('address')} error={errors.address} />
              <Field label="Principal Name" name="principalName" placeholder="Full name"
                value={form.principalName} onChange={set('principalName')} error={errors.principalName} />
            </>
          )}

          {step === 1 && (
            <>
              <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 20 }}>Coordinator Details</h3>
              <Field label="Your Full Name *" name="coordinatorName" placeholder="Full name"
                value={form.coordinatorName} onChange={set('coordinatorName')} error={errors.coordinatorName} />
              <Field label="Phone Number *" name="phone" placeholder="+91 9876543210"
                value={form.phone} onChange={set('phone')} error={errors.phone} />
            </>
          )}

          {step === 2 && (
            <>
              <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 20 }}>Account Setup</h3>
              <Field label="Email Address *" name="email" type="email" placeholder="you@school.com"
                value={form.email} onChange={set('email')} error={errors.email} />
              ...
              <div className="form-group">
                <label className="form-label">Password *</label>
                <div style={{ position: 'relative' }}>
                  <input type={showPass ? 'text' : 'password'} className="form-input" style={{ paddingRight: 40 }} placeholder="Min 8 characters" value={form.password} onChange={set('password')} />
                  <button type="button" onClick={() => setShowPass(s => !s)} style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-tertiary)' }}>
                    {showPass ? <FiEyeOff size={15} /> : <FiEye size={15} />}
                  </button>
                </div>
                {errors.password && <div className="form-error">{errors.password}</div>}
              </div>
              <div className="form-group">
                <label className="form-label">Confirm Password *</label>
                <input type="password" className="form-input" placeholder="Repeat password" value={form.confirmPassword} onChange={set('confirmPassword')} />
                {errors.confirmPassword && <div className="form-error">{errors.confirmPassword}</div>}
              </div>
            </>
          )}

          <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
            {step > 0 && <button className="btn btn-secondary" style={{ flex: 1 }} onClick={back}>Back</button>}
            {step < 2
              ? <button className="btn btn-primary" style={{ flex: 1 }} onClick={next}>Continue</button>
              : <button className="btn btn-primary" style={{ flex: 1 }} onClick={handleSubmit} disabled={loading}>
                  {loading ? <><div className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} /> Registering…</> : 'Create Account'}
                </button>
            }
          </div>
        </div>

        <div style={{ textAlign: 'center', marginTop: 16, fontSize: 13 }}>
          <span style={{ color: 'var(--text-tertiary)' }}>Already registered? </span>
          <Link to="/login" style={{ color: 'var(--emerald-600)', fontWeight: 600, textDecoration: 'none' }}>Sign in</Link>
        </div>
      </div>
    </div>
  )
}