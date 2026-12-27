function initials(name = '') {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase() || 'KB';
}

export default function AuthPanel({
  user,
  mode,
  setMode,
  name,
  setName,
  email,
  setEmail,
  password,
  setPassword,
  adminToken,
  setAdminToken,
  onSubmit,
  onLogout,
}) {
  return (
    <section className="card" id="account" aria-label="Account authentication">
      <div className="card-header">
        <div>
          <span className="card-kicker">Your Account</span>
          <h2 className="card-title">
            {user ? `Welcome back, ${user.name}` : 'Join the Fans'}
          </h2>
        </div>
      </div>

      {user ? (
        <div className="form-stack">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span className="avatar-sm" style={{ width: 40, height: 40, fontSize: 14 }}>
              {initials(user.name)}
            </span>
            <div>
              <strong style={{ display: 'block', fontSize: 14 }}>{user.name}</strong>
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{user.email}</span>
            </div>
            <span className="role-badge" style={{ marginLeft: 'auto', marginTop: 0 }}>
              {user.role}
            </span>
          </div>
          <button type="button" className="btn-secondary" onClick={onLogout}>
            Sign out
          </button>
        </div>
      ) : (
        <>
          <div className="auth-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              className={`auth-tab ${mode === 'login' ? 'active' : ''}`}
              onClick={() => setMode('login')}
            >
              Log in
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signup'}
              className={`auth-tab ${mode === 'signup' ? 'active' : ''}`}
              onClick={() => setMode('signup')}
            >
              Create account
            </button>
          </div>

          <form className="form-stack" onSubmit={onSubmit}>
            {mode === 'signup' && (
              <>
                <div>
                  <label className="field-label" htmlFor="auth-name">
                    Display name
                  </label>
                  <input
                    id="auth-name"
                    className="input"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Aarav"
                    required
                  />
                </div>
                <div>
                  <label className="field-label" htmlFor="auth-admin">
                    Admin invite token (optional)
                  </label>
                  <input
                    id="auth-admin"
                    className="input"
                    value={adminToken}
                    onChange={(e) => setAdminToken(e.target.value)}
                    placeholder="Leave blank for fan account"
                  />
                </div>
              </>
            )}

            <div>
              <label className="field-label" htmlFor="auth-email">
                Email address
              </label>
              <input
                id="auth-email"
                className="input"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
              />
            </div>

            <div>
              <label className="field-label" htmlFor="auth-password">
                Password
              </label>
              <input
                id="auth-password"
                className="input"
                type="password"
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="8+ characters"
                required
              />
            </div>

            <button className="btn-primary" type="submit" style={{ marginTop: 4 }}>
              {mode === 'signup' ? 'Create account' : 'Log in'}
            </button>
          </form>
        </>
      )}
    </section>
  );
}
