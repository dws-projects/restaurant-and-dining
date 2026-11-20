import { useState } from 'react';
import { useApp } from '../store.jsx';
import { Slot, LogoImg } from '../components/Parts.jsx';

export default function Login() {
  const { mi, sendOtp, verifyOtp, staffLogin, busy } = useApp();
  const [type, setType] = useState('c');
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const c = type === 'c';

  const getOtp = async () => {
    if (await sendOtp(name.trim(), mobile.trim())) setOtpSent(true);
  };
  const submit = (e) => {
    e.preventDefault();
    if (c) return otpSent ? verifyOtp(name.trim(), mobile.trim(), otp.trim()) : getOtp();
    return staffLogin(email, pw);
  };

  return (
    <div className="lgin">
      <section className="lgl">
        <LogoImg kind="full" alt="Dineora, every table a better experience" />
        <div className="lgc">
          {[11, 5, 13, 2].map((i, k) => (
            <div key={i}><Slot name={'login-' + (k + 1)} m={mi(i)} /></div>
          ))}
        </div>
      </section>
      <section className="lgr">
        <form className="card acard stack" onSubmit={submit}>
          <h2 className="serif">{c ? 'Welcome' : 'Staff sign in'}</h2>
          <p className="mut">{c ? 'Sign in to reserve a table and order from your seat.' : 'Sign in to manage orders, tables and the kitchen.'}</p>
          <div className="seg">
            <button type="button" className={c ? 'on' : ''} onClick={() => setType('c')}>Customer</button>
            <button type="button" className={c ? '' : 'on'} onClick={() => setType('s')}>Staff</button>
          </div>
          {c ? (
            <>
              <label className="fld">Your name
                <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name" disabled={otpSent} maxLength={40} />
              </label>
              <label className="fld">Mobile number
                <input value={mobile} onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))} inputMode="numeric" maxLength={10} placeholder="10-digit number" disabled={otpSent} />
              </label>
              {otpSent ? (
                <>
                  <label className="fld">Enter OTP
                    <input value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))} inputMode="numeric" maxLength={4} placeholder="4-digit OTP" autoFocus />
                  </label>
                  <button className="b wide" type="submit" disabled={busy}>Verify and continue</button>
                  <p className="mut">Demo OTP: 1234</p>
                </>
              ) : (
                <button className="b wide" type="submit">Get OTP</button>
              )}
            </>
          ) : (
            <>
              <label className="fld">Email
                <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@dineora.in" autoComplete="username" />
              </label>
              <label className="fld">Password
                <input type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" />
              </label>
              <button className="b wide" type="submit">Sign in</button>
              <details>
                <summary className="mut">Demo accounts</summary>
                <p className="mut">Admin: admin@dineora.in / admin123<br />Kitchen: kitchen@dineora.in / kitchen123<br />Front desk: desk@dineora.in / desk123</p>
              </details>
            </>
          )}
        </form>
      </section>
    </div>
  );
}
