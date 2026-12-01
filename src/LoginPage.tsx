import { useState } from 'react';
import { adminLogin } from './adminApi';
import { getApiErrorMessage } from './api';

export function LoginPage({ onSuccess }: { onSuccess: () => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const data = await adminLogin(email, password);
      if (String(data?.role || '') !== 'Admin' || !data?.token) {
        setError('هذا الحساب غير مخوّل للوحة الإدارة');
        return;
      }
      localStorage.setItem('yallahesa_admin_token', data.token);
      onSuccess();
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, 'فشل تسجيل الدخول'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-wrap">
      <form className="card login-card" onSubmit={submit}>
        <img src="/logo.jpg" alt="يلا حصة" className="login-logo" />
        <h2>لوحة الإدارة</h2>
        <p style={{ marginTop: -4, marginBottom: 12, color: 'var(--muted)', fontWeight: 700, fontSize: 13 }}>
          للمسؤولين فقط. الطلاب والمعلمون يستخدمون تطبيق الموبايل.
        </p>
        {error && <div className="error">{error}</div>}
        <div className="field">
          <label>البريد الإلكتروني</label>
          <input className="input" value={email} onChange={(e) => setEmail(e.target.value)} dir="ltr" />
        </div>
        <div className="field">
          <label>كلمة المرور</label>
          <input
            className="input"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            dir="ltr"
          />
        </div>
        <button className="btn" style={{ width: '100%' }} disabled={loading}>
          {loading ? 'جاري الدخول...' : 'دخول الإدارة'}
        </button>
        <p style={{ marginTop: 14, textAlign: 'center', display: 'flex', gap: 14, justifyContent: 'center', flexWrap: 'wrap' }}>
          <a href="/" style={{ color: 'var(--brand)', fontWeight: 800, fontSize: 13 }}>
            الصفحة الرئيسية
          </a>
          <a href="/privacy/ar" style={{ color: 'var(--brand)', fontWeight: 800, fontSize: 13 }}>
            سياسة الخصوصية
          </a>
          <a href="/refund/ar" style={{ color: 'var(--brand)', fontWeight: 800, fontSize: 13 }}>
            سياسة الاسترجاع
          </a>
          <a href="/delete-account" style={{ color: 'var(--brand)', fontWeight: 800, fontSize: 13 }}>
            حذف الحساب
          </a>
        </p>
      </form>
    </div>
  );
}
