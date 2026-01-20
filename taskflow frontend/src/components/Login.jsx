import { useState, useEffect } from 'react';
import './Login.css';

const API_BASE_URL = 'http://localhost:8000';

function Login() {
  const [currentForm, setCurrentForm] = useState('login');
  const [showPassword, setShowPassword] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState('checking');
  
  const [loginData, setLoginData] = useState({ email: '', password: '' });
  const [registerData, setRegisterData] = useState({ username: '', email: '', password: '' });
  const [forgotEmail, setForgotEmail] = useState('');
  
  // New state for password reset
  const [resetToken, setResetToken] = useState('');
  const [resetEmail, setResetEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  const [loading, setLoading] = useState(false);
  const [notification, setNotification] = useState(null);

  // Test backend connection on mount
  useEffect(() => {
    let mounted = true;
    let checkInterval;

    const testConnection = async () => {
      if (!mounted) return;
      
      try {
        console.log('🔍 Testing backend connection...');
        
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 3000);

        const response = await fetch(`${API_BASE_URL}/api/health`, {
          method: 'GET',
          signal: controller.signal,
          headers: {
            'Accept': 'application/json',
          }
        });
        
        clearTimeout(timeoutId);

        if (response.ok) {
          const data = await response.json();
          console.log('✅ Backend connected:', data);
          if (mounted) setConnectionStatus('connected');
        } else {
          console.error('❌ Backend error:', response.status);
          if (mounted) setConnectionStatus('error');
        }
      } catch (error) {
        console.error('❌ Connection failed:', error.message);
        if (mounted) setConnectionStatus('disconnected');
      }
    };

    // Initial test
    testConnection();
    
    // Check every 10 seconds (not too frequent)
    checkInterval = setInterval(testConnection, 10000);

    return () => {
      mounted = false;
      if (checkInterval) clearInterval(checkInterval);
    };
  }, []);

  const showNotification = (message, type = 'info') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 4000);
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    
    console.log('🔐 Login attempt started');
    
    // Check connection first
    if (connectionStatus !== 'connected') {
      showNotification('⚠️ Server is not connected. Please wait...', 'error');
      return;
    }

    const { email, password } = loginData;

    if (!email || !password) {
      showNotification('Please enter both email and password.', 'error');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      showNotification('Please enter a valid email address.', 'error');
      return;
    }

    setLoading(true);
    console.log('📧 Attempting login for:', email);

    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({ email, password }),
      });

      console.log('📡 Login response status:', response.status);
      
      let data;
      try {
        data = await response.json();
        console.log('📦 Login response data:', data);
      } catch (jsonError) {
        console.error('❌ Failed to parse response:', jsonError);
        showNotification('Invalid response from server', 'error');
        return;
      }

      if (!response.ok) {
        console.error('❌ Login failed:', data.message);
        showNotification(`Login failed: ${data.message || response.statusText}`, 'error');
        return;
      }

      // Validate response data
      if (!data.access_token) {
        console.error('❌ No access token in response');
        showNotification('Invalid response from server', 'error');
        return;
      }

      // Store data
      console.log('💾 Storing user data...');
      localStorage.setItem('token', data.access_token);
      localStorage.setItem('username', data.username);
      localStorage.setItem('email', data.email);
      
      console.log('✅ Login successful!');
      console.log('✅ Token stored:', localStorage.getItem('token') ? 'Yes' : 'No');
      console.log('✅ Username:', localStorage.getItem('username'));
      
      showNotification(`Welcome back, ${data.username}!`, 'success');
      
      // Redirect after short delay
      console.log('🔄 Redirecting to dashboard in 1 second...');
      setTimeout(() => {
        console.log('➡️ Redirecting now...');
        window.location.href = '/dashboard';
      }, 1000);

    } catch (error) {
      console.error('💥 Login error:', error);
      showNotification(`Network error: ${error.message}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    
    if (connectionStatus !== 'connected') {
      showNotification('⚠️ Server is not connected. Please wait...', 'error');
      return;
    }
    
    const { username, email, password } = registerData;

    if (!username || !email || !password) {
      showNotification('Please fill all registration fields.', 'error');
      return;
    }

    if (username.length < 3) {
      showNotification('Username must be at least 3 characters long.', 'error');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      showNotification('Please enter a valid email address.', 'error');
      return;
    }

    if (password.length < 6) {
      showNotification('Password must be at least 6 characters long.', 'error');
      return;
    }

    setLoading(true);
    console.log('📝 Attempting registration for:', email);

    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/register`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({ username, email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        showNotification(`Registration failed: ${data.message || response.statusText}`, 'error');
        return;
      }

      console.log('✅ Registration successful');
      showNotification('🎉 Registration successful! You can now log in.', 'success');
      setRegisterData({ username: '', email: '', password: '' });
      
      setTimeout(() => {
        setCurrentForm('login');
        setLoginData(prev => ({ ...prev, email }));
      }, 1500);
      
    } catch (error) {
      console.error('Registration error:', error);
      showNotification(`Network error: ${error.message}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    
    if (!forgotEmail) {
      showNotification('Please enter your registered email.', 'error');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(forgotEmail)) {
      showNotification('Please enter a valid email address.', 'error');
      return;
    }

    setLoading(true);
    console.log('🔑 Checking email:', forgotEmail);

    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/forgot-password`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({ email: forgotEmail }),
      });

      const data = await response.json();
      console.log('📦 Forgot password response:', data);

      if (!response.ok) {
        // Account doesn't exist
        showNotification(`❌ ${data.message || 'Account not found'}`, 'error');
        return;
      }

      // ✅ Account exists! Show reset password form
      if (data.canResetPassword && data.resetToken) {
        console.log('✅ Account found! Token:', data.resetToken);
        setResetToken(data.resetToken);
        setResetEmail(forgotEmail);
        setCurrentForm('reset-password');
        showNotification('✅ Account found! Please enter your new password.', 'success');
      } else {
        // Fallback for unexpected response
        showNotification('Password reset instructions will be sent if the email is registered.', 'info');
        setTimeout(() => setCurrentForm('login'), 2000);
      }
      
    } catch (error) {
      console.error('❌ Forgot password error:', error);
      showNotification(`Network error: ${error.message}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();

    // Validation
    if (!newPassword || !confirmPassword) {
      showNotification('Please fill in both password fields.', 'error');
      return;
    }

    if (newPassword.length < 6) {
      showNotification('Password must be at least 6 characters long.', 'error');
      return;
    }

    if (newPassword !== confirmPassword) {
      showNotification('Passwords do not match!', 'error');
      return;
    }

    setLoading(true);
    console.log('🔄 Resetting password with token...');

    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/reset-password`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({ 
          token: resetToken,
          newPassword: newPassword 
        }),
      });

      const data = await response.json();
      console.log('📦 Reset password response:', data);

      if (!response.ok) {
        showNotification(`Failed: ${data.message || 'Invalid or expired token'}`, 'error');
        return;
      }

      // ✅ Password reset successful!
      console.log('✅ Password reset successful!');
      showNotification('🎉 Password reset successful! You can now log in.', 'success');
      
      // Clear form data
      setResetToken('');
      setResetEmail('');
      setNewPassword('');
      setConfirmPassword('');
      setForgotEmail('');
      
      // Redirect to login with the email pre-filled
      setTimeout(() => {
        setCurrentForm('login');
        setLoginData(prev => ({ ...prev, email: resetEmail }));
      }, 2000);
      
    } catch (error) {
      console.error('❌ Reset password error:', error);
      showNotification(`Network error: ${error.message}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      {/* Connection Status Indicator */}
      <div className={`connection-indicator ${connectionStatus}`}>
        {connectionStatus === 'connected' && '🟢 Server Connected'}
        {connectionStatus === 'disconnected' && '🔴 Server Disconnected'}
        {connectionStatus === 'checking' && '🟡 Checking Server...'}
        {connectionStatus === 'error' && '🔴 Server Error'}
      </div>

      {notification && (
        <div className={`notification ${notification.type}`}>
          {notification.message}
        </div>
      )}

      <div className="container">
        {/* Left Panel */}
        <div className="left-panel">
          <div className="decorative-circle circle-blue"></div>
          <div className="decorative-circle circle-purple"></div>
          <div className="decorative-circle circle-indigo"></div>

          <div className="logo">Task Flow<br />Dashboard</div>

          <div className="form-container">
            {/* Login Form */}
            {currentForm === 'login' && (
              <form onSubmit={handleLogin} autoComplete="off">
                <div className="form-group">
                  <label htmlFor="username">Email</label>
                  <input
                    type="email"
                    id="username"
                    value={loginData.email}
                    onChange={(e) => setLoginData({ ...loginData, email: e.target.value })}
                    placeholder="Enter your email"
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="password">Password</label>
                  <div className="password-field">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      id="password"
                      value={loginData.password}
                      onChange={(e) => setLoginData({ ...loginData, password: e.target.value })}
                      placeholder="Enter your password"
                      required
                    />
                    <button
                      type="button"
                      className="password-toggle"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label="Toggle password visibility"
                    >
                      👁
                    </button>
                  </div>
                </div>

                <div className="forgot-password">
                  <a href="#" onClick={(e) => { e.preventDefault(); setCurrentForm('forgot'); }}>
                    Forgot Password?
                  </a>
                </div>

                <div className="button-group">
                  <button 
                    type="submit" 
                    className="login-btn" 
                    disabled={loading || connectionStatus !== 'connected'}
                  >
                    {loading ? 'Logging in...' : 'LOGIN'}
                  </button>
                  <button
                    type="button"
                    className="arrow-btn"
                    onClick={() => alert('Please log in to continue.')}
                  >
                    →
                  </button>
                </div>
              </form>
            )}

            {/* Register Form */}
            {currentForm === 'register' && (
              <form onSubmit={handleRegister} autoComplete="off">
                <div className="form-group">
                  <label htmlFor="register-username">Username</label>
                  <input
                    type="text"
                    id="register-username"
                    value={registerData.username}
                    onChange={(e) => setRegisterData({ ...registerData, username: e.target.value })}
                    placeholder="Enter your username"
                    required
                    minLength="3"
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="register-email">Email</label>
                  <input
                    type="email"
                    id="register-email"
                    value={registerData.email}
                    onChange={(e) => setRegisterData({ ...registerData, email: e.target.value })}
                    placeholder="Enter your email"
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="register-password">Password</label>
                  <input
                    type="password"
                    id="register-password"
                    value={registerData.password}
                    onChange={(e) => setRegisterData({ ...registerData, password: e.target.value })}
                    placeholder="Enter your password (min 6 chars)"
                    required
                    minLength="6"
                  />
                </div>

                <div className="button-group">
                  <button 
                    type="submit" 
                    className="login-btn" 
                    disabled={loading || connectionStatus !== 'connected'}
                  >
                    {loading ? 'Registering...' : 'REGISTER'}
                  </button>
                </div>

                <div className="back-to-login-link">
                  <a href="#" onClick={(e) => { e.preventDefault(); setCurrentForm('login'); }} className="back-to-login">
                    Back to Login
                  </a>
                </div>
              </form>
            )}

            {/* Forgot Password Form */}
            {currentForm === 'forgot' && (
              <form onSubmit={handleForgotPassword} autoComplete="off">
                <div className="form-group">
                  <label htmlFor="forgot-email">Enter your registered email</label>
                  <input
                    type="email"
                    id="forgot-email"
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    placeholder="Email address"
                    required
                  />
                </div>

                <div className="button-group">
                  <button 
                    type="submit" 
                    className="login-btn" 
                    disabled={loading || connectionStatus !== 'connected'}
                  >
                    {loading ? 'Checking...' : 'Check Email'}
                  </button>
                </div>

                <div className="back-to-login-link">
                  <a href="#" onClick={(e) => { e.preventDefault(); setCurrentForm('login'); }} className="back-to-login">
                    Back to Login
                  </a>
                </div>
              </form>
            )}

            {/* NEW: Reset Password Form */}
            {currentForm === 'reset-password' && (
              <form onSubmit={handleResetPassword} autoComplete="off">
                <div className="form-group">
                  <label>Email</label>
                  <input
                    type="email"
                    value={resetEmail}
                    disabled
                    style={{ backgroundColor: '#f0f0f0', cursor: 'not-allowed' }}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="new-password">New Password</label>
                  <div className="password-field">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      id="new-password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Enter new password (min 6 chars)"
                      required
                      minLength="6"
                    />
                    <button
                      type="button"
                      className="password-toggle"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label="Toggle password visibility"
                    >
                      👁
                    </button>
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="confirm-password">Confirm Password</label>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    id="confirm-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm new password"
                    required
                    minLength="6"
                  />
                </div>

                <div className="button-group">
                  <button 
                    type="submit" 
                    className="login-btn" 
                    disabled={loading || connectionStatus !== 'connected'}
                  >
                    {loading ? 'Resetting...' : 'Reset Password'}
                  </button>
                </div>

                <div className="back-to-login-link">
                  <a href="#" onClick={(e) => { 
                    e.preventDefault(); 
                    setCurrentForm('login');
                    setResetToken('');
                    setResetEmail('');
                    setNewPassword('');
                    setConfirmPassword('');
                  }} className="back-to-login">
                    Back to Login
                  </a>
                </div>
              </form>
            )}
          </div>

          {currentForm === 'login' && (
            <div className="register-link">
              Don't have an account?
              <a href="#" onClick={(e) => { e.preventDefault(); setCurrentForm('register'); }}>REGISTER</a>
            </div>
          )}
        </div>

        {/* Right Panel - Dashboard Preview */}
        <div className="right-panel">
          <div className="dashboard-preview">
            <div className="preview-content">
              <div className="dashboard-mockup">
                <div className="mockup-header">
                  <div className="mockup-title">Dashboard Overview</div>
                  <div className="mockup-controls">
                    <div className="control-dot"></div>
                    <div className="control-dot"></div>
                    <div className="control-dot"></div>
                  </div>
                </div>

                <div className="mockup-stats">
                  <div className="stat-card">
                    <div className="stat-number">2,847</div>
                    <div className="stat-label">Active Tasks</div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-number">94%</div>
                    <div className="stat-label">Completion Rate</div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-number">156</div>
                    <div className="stat-label">Team Members</div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-number">12</div>
                    <div className="stat-label">Active Projects</div>
                  </div>
                </div>

                <div className="mockup-chart">
                  <div className="chart-bars">
                    <div className="chart-bar"></div>
                    <div className="chart-bar"></div>
                    <div className="chart-bar"></div>
                    <div className="chart-bar"></div>
                    <div className="chart-bar"></div>
                    <div className="chart-bar"></div>
                  </div>
                </div>
              </div>

              <h2 className="preview-title">Task Flow Dashboard</h2>
              <p className="preview-description">
                Streamline your workflow and boost productivity with our
                comprehensive task management platform. Built for teams and
                individuals who demand excellence.
              </p>

              <div className="feature-list">
                <div className="feature-item">
                  <div className="feature-icon">📊</div>
                  <div className="feature-text">Advanced Analytics</div>
                </div>
                <div className="feature-item">
                  <div className="feature-icon">⚡</div>
                  <div className="feature-text">Real-time Updates</div>
                </div>
                <div className="feature-item">
                  <div className="feature-icon">👥</div>
                  <div className="feature-text">Team Collaboration</div>
                </div>
                <div className="feature-item">
                  <div className="feature-icon">🔒</div>
                  <div className="feature-text">Security</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;