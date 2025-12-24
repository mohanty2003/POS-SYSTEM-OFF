import { useState, useRef, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { ShoppingBag, Lock, AlertCircle } from 'lucide-react';

export default function Auth() {
  const [pin, setPin] = useState(['', '', '', '', '', '']);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const { login, businessProfile } = useAuth();

  useEffect(() => {
    // Focus first input on mount
    inputRefs.current[0]?.focus();
  }, []);

  const handlePinChange = (index: number, value: string) => {
    // Only allow digits
    const digit = value.replace(/\D/g, '').slice(-1);
    
    const newPin = [...pin];
    newPin[index] = digit;
    setPin(newPin);
    setError('');

    // Auto-focus next input
    if (digit && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }

    // Auto-submit when all digits are entered
    if (digit && index === 5) {
      const fullPin = [...newPin.slice(0, 5), digit].join('');
      if (fullPin.length >= 4) {
        handleLogin(fullPin);
      }
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace') {
      if (!pin[index] && index > 0) {
        inputRefs.current[index - 1]?.focus();
      }
      const newPin = [...pin];
      newPin[index] = '';
      setPin(newPin);
    } else if (e.key === 'Enter') {
      const fullPin = pin.join('');
      if (fullPin.length >= 4) {
        handleLogin(fullPin);
      }
    }
  };

  const handleLogin = async (pinCode: string) => {
    setLoading(true);
    setError('');

    try {
      const success = await login(pinCode);
      if (!success) {
        setError('Incorrect PIN. Please try again.');
        setPin(['', '', '', '', '', '']);
        inputRefs.current[0]?.focus();
      }
    } catch (err) {
      setError('An error occurred. Please try again.');
      setPin(['', '', '', '', '', '']);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const fullPin = pin.join('');
    if (fullPin.length >= 4) {
      handleLogin(fullPin);
    } else {
      setError('Please enter your PIN');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-2xl shadow-2xl p-8">
          {/* Logo */}
          <div className="flex items-center justify-center mb-6">
            {businessProfile?.logo_url ? (
              <div className="w-24 h-24 p-2 rounded-2xl shadow-lg bg-white border border-slate-200 flex items-center justify-center">
                <img 
                  src={businessProfile.logo_url} 
                  alt={businessProfile.business_name || 'Business Logo'} 
                  className="max-w-full max-h-full object-contain"
                />
              </div>
            ) : (
              <div className="bg-slate-900 p-4 rounded-2xl shadow-lg">
                <ShoppingBag className="w-10 h-10 text-white" />
              </div>
            )}
          </div>

          {/* Business Name */}
          <h1 className="text-2xl font-bold text-center text-slate-900 mb-1">
            {businessProfile?.business_name || 'POS System'}
          </h1>
          <p className="text-center text-slate-600 mb-8">
            Enter your PIN to unlock
          </p>

          {/* Error Message */}
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6 flex items-center gap-2">
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* PIN Form */}
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="flex items-center justify-center gap-1">
              <Lock className="w-5 h-5 text-slate-400 mr-2" />
              {pin.map((digit, index) => (
                <input
                  key={index}
                  ref={(el) => (inputRefs.current[index] = el)}
                  type="password"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handlePinChange(index, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(index, e)}
                  className="w-12 h-14 text-center text-2xl font-bold border-2 border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-900 focus:border-slate-900 transition-all disabled:bg-slate-100"
                  disabled={loading}
                />
              ))}
            </div>

            <button
              type="submit"
              disabled={loading || pin.filter(d => d).length < 4}
              className="w-full bg-slate-900 text-white py-4 rounded-xl font-medium hover:bg-slate-800 transition-all disabled:opacity-50 disabled:cursor-not-allowed text-lg flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent" />
                  Verifying...
                </>
              ) : (
                'Unlock'
              )}
            </button>
          </form>

          {/* Footer */}
          <div className="mt-8 pt-6 border-t border-slate-200 text-center">
            <p className="text-sm text-slate-500">
              Offline POS System
            </p>
            <p className="text-xs text-slate-400 mt-1">
              {businessProfile?.address}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
