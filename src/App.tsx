import { useState } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import Auth from './components/Auth';
import Dashboard from './components/Dashboard';
import Inventory from './components/Inventory';
import POS from './components/POS';
import Sales from './components/Sales';
import CreditManagement from './components/CreditManagement';
import { LayoutDashboard, Package, ShoppingCart, TrendingUp, LogOut, Menu, X, Building2, User, MapPin, FileText, Image, Edit3, Lock, CreditCard } from 'lucide-react';

function BusinessProfileSetup() {
  const { setupBusiness } = useAuth();
  const [step, setStep] = useState(1); // Step 1: Business details, Step 2: Security
  const [businessName, setBusinessName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [email, setEmail] = useState('');
  const [gstin, setGstin] = useState('');
  const [address, setAddress] = useState('');
  const [fssaiNo, setFssaiNo] = useState('');
  const [logoPreview, setLogoPreview] = useState<string>('');
  const [pinCode, setPinCode] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  // Profile security - separate from unlock PIN
  const [profileSecurityType, setProfileSecurityType] = useState<'same_as_unlock' | 'pin' | 'password'>('same_as_unlock');
  const [profilePassword, setProfilePassword] = useState('');
  const [confirmProfilePassword, setConfirmProfilePassword] = useState('');

  const handleNext = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Validate step 1 fields
    if (!businessName.trim()) {
      setError('Business name is required');
      return;
    }
    if (!ownerName.trim()) {
      setError('Owner name is required');
      return;
    }
    if (!mobileNumber.trim()) {
      setError('Mobile number is required');
      return;
    }
    if (!/^[0-9]{10}$/.test(mobileNumber)) {
      setError('Mobile number must be 10 digits');
      return;
    }
    if (!email.trim()) {
      setError('Email is required');
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setError('Please enter a valid email address');
      return;
    }
    if (!address.trim()) {
      setError('Business address is required');
      return;
    }

    setStep(2);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (!businessName.trim()) throw new Error('Business name is required');
      if (!ownerName.trim()) throw new Error('Owner name is required');
      if (!address.trim()) throw new Error('Business address is required');
      if (!pinCode || pinCode.length !== 6) throw new Error('Unlock PIN must be exactly 6 digits');
      if (!/^\d{6}$/.test(pinCode)) throw new Error('Unlock PIN must contain only numbers');
      if (pinCode !== confirmPin) throw new Error('Unlock PINs do not match');
      
      // Validate profile security if separate
      let finalProfilePassword = '';
      let finalSecurityType: 'unlock_pin' | 'pin' | 'password' = 'unlock_pin';
      
      if (profileSecurityType === 'pin') {
        if (!profilePassword || profilePassword.length !== 6) throw new Error('Profile PIN must be exactly 6 digits');
        if (!/^\d{6}$/.test(profilePassword)) throw new Error('Profile PIN must contain only numbers');
        if (profilePassword !== confirmProfilePassword) throw new Error('Profile PINs do not match');
        finalProfilePassword = profilePassword;
        finalSecurityType = 'pin';
      } else if (profileSecurityType === 'password') {
        if (!profilePassword || profilePassword.length < 6) throw new Error('Profile password must be at least 6 characters');
        if (profilePassword !== confirmProfilePassword) throw new Error('Profile passwords do not match');
        finalProfilePassword = profilePassword;
        finalSecurityType = 'password';
      }

      await setupBusiness({
        business_name: businessName.trim(),
        owner_name: ownerName.trim(),
        mobile_number: mobileNumber.trim(),
        email: email.trim(),
        gstin: gstin.trim(),
        address: address.trim(),
        fssai_no: fssaiNo.trim(),
        logo_url: logoPreview,
        pin_code: pinCode,
        profile_password: finalProfilePassword,
        profile_security_type: finalSecurityType,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-lg max-h-screen overflow-y-auto">
        <div className="bg-white rounded-2xl shadow-2xl p-6">
          <div className="flex items-center justify-center mb-4">
            <div className="bg-slate-900 p-3 rounded-xl">
              <Building2 className="w-8 h-8 text-white" />
            </div>
          </div>

          <h1 className="text-xl font-bold text-center text-slate-900 mb-1">
            Setup Your Business
          </h1>
          <p className="text-center text-slate-600 mb-1 text-sm">
            {step === 1 ? 'Step 1 of 2: Business Information' : 'Step 2 of 2: Security Setup'}
          </p>
          
          {/* Progress indicator */}
          <div className="flex gap-2 mb-4 justify-center">
            <div className={`h-2 w-20 rounded-full ${step >= 1 ? 'bg-slate-900' : 'bg-slate-200'}`} />
            <div className={`h-2 w-20 rounded-full ${step >= 2 ? 'bg-slate-900' : 'bg-slate-200'}`} />
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-lg mb-4 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={step === 1 ? handleNext : handleSubmit} className="space-y-3">
            {step === 1 && (
              <>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Business Name *
                  </label>
                  <input
                    type="text"
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-900 focus:border-transparent transition-all"
                    placeholder="Your Business Name"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1 flex items-center gap-1">
                    <User className="w-3 h-3" />
                    Owner Name *
                  </label>
                  <input
                    type="text"
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-900 focus:border-transparent transition-all"
                    placeholder="Business Owner's Full Name"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Mobile Number *
                    </label>
                    <input
                      type="tel"
                      value={mobileNumber}
                      onChange={(e) => setMobileNumber(e.target.value.replace(/\D/g, '').slice(0, 10))}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-900 focus:border-transparent transition-all"
                      placeholder="10 digit number"
                      maxLength={10}
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Email *
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-900 focus:border-transparent transition-all"
                      placeholder="business@email.com"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1 flex items-center gap-1">
                    <MapPin className="w-3 h-3" />
                    Business Address *
                  </label>
                  <textarea
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-900 focus:border-transparent transition-all"
                    placeholder="Complete business address"
                    rows={2}
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1 flex items-center gap-1">
                      <FileText className="w-3 h-3" />
                      GSTIN
                      <span className="text-slate-400 text-xs">(Optional)</span>
                    </label>
                    <input
                      type="text"
                      value={gstin}
                      onChange={(e) => setGstin(e.target.value.toUpperCase())}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-900 focus:border-transparent transition-all"
                      placeholder="22AAAAA0000A1Z5"
                      maxLength={15}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1 flex items-center gap-1">
                      <FileText className="w-3 h-3" />
                      FSSAI No.
                      <span className="text-slate-400 text-xs">(Optional)</span>
                    </label>
                    <input
                      type="text"
                      value={fssaiNo}
                      onChange={(e) => setFssaiNo(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-900 focus:border-transparent transition-all"
                      placeholder="14 digit number"
                      maxLength={14}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1 flex items-center gap-1">
                    <Image className="w-3 h-3" />
                    Business Logo
                    <span className="text-slate-400 text-xs">(Optional)</span>
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        if (file.size > 500000) {
                          setError('Image size should be less than 500KB');
                          setTimeout(() => setError(''), 3000);
                          return;
                        }
                        const reader = new FileReader();
                        reader.onloadend = () => {
                          setLogoPreview(reader.result as string);
                        };
                        reader.readAsDataURL(file);
                      }
                    }}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-900 focus:border-transparent transition-all"
                  />
                  {logoPreview && (
                    <div className="mt-2 flex justify-center">
                      <img 
                        src={logoPreview} 
                        alt="Logo preview" 
                        className="h-12 object-contain rounded"
                      />
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-slate-900 text-white py-2 rounded-lg font-medium hover:bg-slate-800 transition-all disabled:opacity-50 disabled:cursor-not-allowed mt-4 text-sm"
                >
                  {loading ? 'Please wait...' : 'Next'}
                </button>
              </>
            )}

            {step === 2 && (
              <>
                <div className="border-t border-slate-200 pt-3">
                  <h3 className="text-base font-semibold text-slate-900 mb-2 flex items-center gap-2">
                    <Lock className="w-4 h-4" />
                    Create Unlock PIN
                  </h3>
                  <p className="text-xs text-slate-600 mb-3">
                    Create a <span className="font-semibold text-slate-900">6-digit numeric PIN</span> for employees to unlock the POS system.
                  </p>
                  
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Unlock PIN * <span className="text-xs text-slate-500">({pinCode.length}/6 digits)</span>
                      </label>
                      <input
                        type="password"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        value={pinCode}
                        onChange={(e) => setPinCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-slate-900 focus:border-transparent transition-all text-center text-xl tracking-widest ${pinCode.length === 6 ? 'border-green-500 bg-green-50' : 'border-slate-300'}`}
                        placeholder="••••••"
                        maxLength={6}
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Confirm PIN * <span className="text-xs text-slate-500">({confirmPin.length}/6 digits)</span>
                      </label>
                      <input
                        type="password"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        value={confirmPin}
                        onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-slate-900 focus:border-transparent transition-all text-center text-xl tracking-widest ${confirmPin.length === 6 && confirmPin === pinCode ? 'border-green-500 bg-green-50' : confirmPin.length === 6 && confirmPin !== pinCode ? 'border-red-500 bg-red-50' : 'border-slate-300'}`}
                        placeholder="••••••"
                        maxLength={6}
                        required
                      />
                    </div>
                  </div>
                  {pinCode && confirmPin && pinCode !== confirmPin && (
                    <p className="text-red-500 text-xs mt-1">PINs do not match</p>
                  )}
                  {pinCode && pinCode.length >= 4 && pinCode === confirmPin && (
                    <p className="text-green-500 text-xs mt-1">✓ PINs match</p>
                  )}
                </div>

                {/* Profile Security Section */}
                <div className="border-t border-slate-200 pt-3 mt-3">
                  <h3 className="text-base font-semibold text-slate-900 mb-2 flex items-center gap-2">
                    <Lock className="w-4 h-4 text-amber-600" />
                    Profile Security (Owner Only)
                  </h3>
                  <p className="text-xs text-slate-600 mb-2">
                    Set a separate password/PIN to protect profile editing. This prevents employees from changing business settings.
                  </p>
                  
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-2 mb-3">
                    <p className="text-xs text-blue-800">
                      <strong>Note:</strong> For initial setup, your current profile password is your <span className="font-semibold">Unlock PIN</span>. You can change it later from the profile edit section.
                    </p>
                  </div>
                  
                  <div className="space-y-2 mb-3">
                    <label className="flex items-center gap-2 p-2 border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50 transition-colors">
                      <input
                        type="radio"
                        name="profileSecurity"
                        value="same_as_unlock"
                        checked={profileSecurityType === 'same_as_unlock'}
                        onChange={() => setProfileSecurityType('same_as_unlock')}
                        className="w-3 h-3 text-slate-900"
                      />
                      <div>
                        <p className="text-sm font-medium text-slate-900">Use Unlock PIN</p>
                        <p className="text-xs text-slate-500">Same as the unlock PIN above (not recommended if sharing with employees)</p>
                      </div>
                    </label>
                    
                    <label className="flex items-center gap-2 p-2 border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50 transition-colors">
                      <input
                        type="radio"
                        name="profileSecurity"
                        value="pin"
                        checked={profileSecurityType === 'pin'}
                        onChange={() => setProfileSecurityType('pin')}
                        className="w-3 h-3 text-slate-900"
                      />
                      <div>
                        <p className="text-sm font-medium text-slate-900">Separate 6-digit PIN</p>
                        <p className="text-xs text-slate-500">A different PIN only you know for profile access</p>
                      </div>
                    </label>
                    
                    <label className="flex items-center gap-2 p-2 border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50 transition-colors">
                      <input
                        type="radio"
                        name="profileSecurity"
                        value="password"
                        checked={profileSecurityType === 'password'}
                        onChange={() => setProfileSecurityType('password')}
                        className="w-3 h-3 text-slate-900"
                      />
                      <div>
                        <p className="text-sm font-medium text-slate-900">Password</p>
                        <p className="text-xs text-slate-500">A text password (more secure, minimum 6 characters)</p>
                      </div>
                    </label>
                  </div>
                  
                  {profileSecurityType === 'pin' && (
                    <div className="bg-amber-50 border border-amber-200 rounded-lg p-2 space-y-2">
                      <p className="text-xs font-medium text-amber-800">Create Profile PIN (6 digits)</p>
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="password"
                          inputMode="numeric"
                          pattern="[0-9]*"
                          value={profilePassword}
                          onChange={(e) => setProfilePassword(e.target.value.replace(/\D/g, '').slice(0, 6))}
                          className={`w-full px-2 py-1.5 border rounded-lg text-center text-lg tracking-widest ${profilePassword.length === 6 ? 'border-green-500 bg-green-50' : 'border-amber-300'}`}
                          placeholder="PIN"
                          maxLength={6}
                        />
                        <input
                          type="password"
                          inputMode="numeric"
                          pattern="[0-9]*"
                          value={confirmProfilePassword}
                          onChange={(e) => setConfirmProfilePassword(e.target.value.replace(/\D/g, '').slice(0, 6))}
                          className={`w-full px-2 py-1.5 border rounded-lg text-center text-lg tracking-widest ${confirmProfilePassword.length === 6 && confirmProfilePassword === profilePassword ? 'border-green-500 bg-green-50' : confirmProfilePassword.length > 0 && confirmProfilePassword !== profilePassword ? 'border-red-500 bg-red-50' : 'border-amber-300'}`}
                          placeholder="Confirm"
                          maxLength={6}
                        />
                      </div>
                    </div>
                  )}
                  
                  {profileSecurityType === 'password' && (
                    <div className="bg-amber-50 border border-amber-200 rounded-lg p-2 space-y-2">
                      <p className="text-xs font-medium text-amber-800">Create Profile Password (min. 6 characters)</p>
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="password"
                          value={profilePassword}
                          onChange={(e) => setProfilePassword(e.target.value)}
                          className={`w-full px-2 py-1.5 text-sm border rounded-lg ${profilePassword.length >= 6 ? 'border-green-500 bg-green-50' : 'border-amber-300'}`}
                          placeholder="Password"
                        />
                        <input
                          type="password"
                          value={confirmProfilePassword}
                          onChange={(e) => setConfirmProfilePassword(e.target.value)}
                          className={`w-full px-2 py-1.5 text-sm border rounded-lg ${confirmProfilePassword.length >= 6 && confirmProfilePassword === profilePassword ? 'border-green-500 bg-green-50' : confirmProfilePassword.length > 0 && confirmProfilePassword !== profilePassword ? 'border-red-500 bg-red-50' : 'border-amber-300'}`}
                          placeholder="Confirm Password"
                        />
                      </div>
                    </div>
                  )}
            </div>

            <div className="flex gap-3 mt-4">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="w-1/3 bg-slate-200 text-slate-700 py-2 rounded-lg text-sm font-medium hover:bg-slate-300 transition-all"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={loading}
                className="w-2/3 bg-slate-900 text-white py-2 rounded-lg text-sm font-medium hover:bg-slate-800 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Saving...' : 'Save Business Profile'}
              </button>
            </div>
            </>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}

interface EditProfileModalProps {
  businessProfile: {
    business_name: string;
    owner_name: string;
    gstin?: string;
    address: string;
    fssai_no?: string;
    logo_url?: string;
  };
  onClose: () => void;
  onSave: (data: {
    business_name: string;
    owner_name: string;
    gstin?: string;
    address: string;
    fssai_no?: string;
    logo_url?: string;
  }) => Promise<void>;
}

function EditProfileModal({ businessProfile, onClose, onSave }: EditProfileModalProps) {
  const { changePin } = useAuth();
  const [businessName, setBusinessName] = useState(businessProfile.business_name);
  const [ownerName, setOwnerName] = useState(businessProfile.owner_name);
  const [gstin, setGstin] = useState(businessProfile.gstin || '');
  const [address, setAddress] = useState(businessProfile.address);
  const [fssaiNo, setFssaiNo] = useState(businessProfile.fssai_no || '');
  const [logoUrl] = useState(businessProfile.logo_url || '');
  const [logoPreview, setLogoPreview] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  // Verification and security states
  const [isVerified, setIsVerified] = useState(false);
  const [needsProfilePasswordSetup, setNeedsProfilePasswordSetup] = useState(false);
  const [verifyPassword, setVerifyPassword] = useState('');
  const [securityType, setSecurityType] = useState<string>('unlock_pin');
  const [checkingSecurityType, setCheckingSecurityType] = useState(true);
  
  // Load security type on mount to check if profile password exists
  useState(() => {
    import('./lib/database').then(({ db }) => {
      db.getProfileSecurityType().then((type) => {
        setSecurityType(type);
        // If security type is 'unlock_pin', it means no separate profile password is set
        setNeedsProfilePasswordSetup(type === 'unlock_pin');
        setCheckingSecurityType(false);
      });
    });
  });
  
  // Unlock PIN change states
  const [showPinChange, setShowPinChange] = useState(false);
  const [pinChangeVerified, setPinChangeVerified] = useState(false);
  const [pinChangeVerifyPassword, setPinChangeVerifyPassword] = useState('');
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmNewPin, setConfirmNewPin] = useState('');
  const [pinChangeLoading, setPinChangeLoading] = useState(false);
  const [pinChangeSuccess, setPinChangeSuccess] = useState(false);
  const [pinChangeError, setPinChangeError] = useState('');
  
  // Profile password change states
  const [showProfilePasswordChange, setShowProfilePasswordChange] = useState(false);
  const [profilePasswordChangeVerified, setProfilePasswordChangeVerified] = useState(false);
  const [profilePasswordChangeVerifyPassword, setProfilePasswordChangeVerifyPassword] = useState('');
  const [currentProfilePassword, setCurrentProfilePassword] = useState('');
  const [newProfilePassword, setNewProfilePassword] = useState('');
  const [confirmNewProfilePassword, setConfirmNewProfilePassword] = useState('');
  const [newSecurityType, setNewSecurityType] = useState<'pin' | 'password'>('pin');
  const [profilePasswordChangeLoading, setProfilePasswordChangeLoading] = useState(false);
  const [profilePasswordChangeSuccess, setProfilePasswordChangeSuccess] = useState(false);
  const [profilePasswordChangeError, setProfilePasswordChangeError] = useState('');
  
  // Save verification states
  const [saveVerifyPassword, setSaveVerifyPassword] = useState('');
  const [savePasswordVerified, setSavePasswordVerified] = useState(false);

  const handlePinChange = async () => {
    setPinChangeError('');
    setPinChangeSuccess(false);
    
    if (!currentPin || currentPin.length < 4) {
      setPinChangeError('Please enter your current PIN');
      return;
    }
    if (!newPin || newPin.length !== 6) {
      setPinChangeError('New PIN must be 6 digits');
      return;
    }
    if (!/^\d{6}$/.test(newPin)) {
      setPinChangeError('PIN must contain only numbers');
      return;
    }
    if (newPin !== confirmNewPin) {
      setPinChangeError('New PINs do not match');
      return;
    }
    if (currentPin === newPin) {
      setPinChangeError('New PIN must be different from current PIN');
      return;
    }

    setPinChangeLoading(true);
    try {
      const success = await changePin(currentPin, newPin);
      if (success) {
        setPinChangeSuccess(true);
        setCurrentPin('');
        setNewPin('');
        setConfirmNewPin('');
        setTimeout(() => {
          setShowPinChange(false);
          setPinChangeSuccess(false);
        }, 2000);
      } else {
        setPinChangeError('Current PIN is incorrect');
      }
    } catch (err) {
      setPinChangeError('Failed to change PIN');
    } finally {
      setPinChangeLoading(false);
    }
  };

  const handleVerifyOrCreateProfilePassword = async () => {
    setError('');
    
    if (!verifyPassword) {
      setError(needsProfilePasswordSetup ? 'Please create a profile password/PIN' : 'Please enter your profile password/PIN');
      return;
    }

    setLoading(true);
    try {
      const { db } = await import('./lib/database');
      
      if (needsProfilePasswordSetup) {
        // First-time setup: create profile password
        // Validate based on selected security type
        if (securityType === 'pin' && verifyPassword.length !== 6) {
          throw new Error('Profile PIN must be 6 digits');
        }
        if (securityType === 'password' && verifyPassword.length < 6) {
          throw new Error('Profile password must be at least 6 characters');
        }
        
        // Change from unlock_pin to the selected type with the new password
        const success = await db.changeProfilePassword('', verifyPassword, securityType as 'pin' | 'password');
        if (success) {
          setIsVerified(true);
          setNeedsProfilePasswordSetup(false);
        } else {
          throw new Error('Failed to create profile password');
        }
      } else {
        // Verify existing profile password
        const isValid = await db.verifyProfilePassword(verifyPassword);
        if (!isValid) {
          throw new Error('Incorrect profile password/PIN');
        }
  // Show loading state while checking security type
  if (checkingSecurityType) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-8">
          <div className="flex flex-col items-center gap-4">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-slate-900"></div>
            <p className="text-slate-600">Loading...</p>
          </div>
        </div>
      </div>
    );
  }

  // Show verification/creation screen if not yet verified
  if (!isVerified) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-2xl shadow-xl w-full max-w-md">
          <div className="p-6 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Lock className="w-6 h-6" />
              {needsProfilePasswordSetup ? 'Create Profile Password' : 'Verify Profile Password'}
            </h2>
            <button
              onClick={onClose}
              className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-6 space-y-4">
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
                {error}
              </div>
            )}

            {needsProfilePasswordSetup ? (
              <>
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                  <p className="text-sm text-amber-800 mb-2">
                    <strong>First-time setup:</strong> Create a profile password/PIN to secure your business profile.
                  </p>
                  <p className="text-xs text-amber-600">
                    This is different from the unlock PIN and will be required to edit business details.
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Choose Security Type
                  </label>
                  <div className="flex gap-3">
                    <label className="flex items-center gap-2 p-3 border-2 border-slate-300 rounded-lg cursor-pointer hover:bg-slate-50 flex-1">
                      <input
                        type="radio"
                        value="pin"
                        checked={securityType === 'pin'}
                        onChange={() => {
                          setSecurityType('pin');
                          setVerifyPassword('');
                        }}
                        className="w-4 h-4"
                      />
                      <span className="text-sm font-medium">6-digit PIN</span>
                    </label>
                    <label className="flex items-center gap-2 p-3 border-2 border-slate-300 rounded-lg cursor-pointer hover:bg-slate-50 flex-1">
                      <input
                        type="radio"
                        value="password"
                        checked={securityType === 'password'}
                        onChange={() => {
                          setSecurityType('password');
                          setVerifyPassword('');
                        }}
                        className="w-4 h-4"
                      />
                      <span className="text-sm font-medium">Password</span>
                    </label>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Create Profile {securityType === 'pin' ? 'PIN' : 'Password'} *
                    {securityType === 'pin' && <span className="text-xs text-slate-500 ml-2">({verifyPassword.length}/6)</span>}
                  </label>
                  <input
                    type="password"
                    inputMode={securityType === 'pin' ? 'numeric' : undefined}
                    value={verifyPassword}
                    onChange={(e) => setVerifyPassword(securityType === 'pin' ? e.target.value.replace(/\D/g, '').slice(0, 6) : e.target.value)}
                    className={`w-full px-4 py-3 border-2 rounded-lg focus:ring-2 focus:ring-slate-900 focus:border-transparent transition-all ${securityType === 'pin' ? 'text-center text-2xl tracking-widest' : ''} ${securityType === 'pin' && verifyPassword.length === 6 ? 'border-green-500 bg-green-50' : 'border-slate-300'}`}
                    placeholder={securityType === 'pin' ? '••••••' : 'Min 6 characters'}
                    maxLength={securityType === 'pin' ? 6 : undefined}
                    autoFocus
                  />
                </div>
              </>
            ) : (
              <>
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
                  <p className="text-sm text-slate-700">
                    Enter your profile {securityType === 'password' ? 'password' : 'PIN'} to edit business details.
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Current security: <span className="font-medium">{securityType === 'pin' ? 'Separate PIN' : 'Password'}</span>
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Profile {securityType === 'password' ? 'Password' : 'PIN'} *
                  </label>
                  <input
                    type="password"
                    inputMode={securityType === 'password' ? undefined : 'numeric'}
                    value={verifyPassword}
                    onChange={(e) => setVerifyPassword(securityType === 'password' ? e.target.value : e.target.value.replace(/\D/g, ''))}
                    className={`w-full px-4 py-3 border-2 border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-900 focus:border-transparent transition-all ${securityType !== 'password' ? 'text-center text-2xl tracking-widest' : ''}`}
                    placeholder={securityType === 'password' ? 'Enter your password' : '••••••'}
                    autoFocus
                  />
                </div>
              </>
            )}

            <div className="flex gap-3 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 px-4 py-3 border border-slate-300 text-slate-700 rounded-lg font-medium hover:bg-slate-50 transition-all"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleVerifyOrCreateProfilePassword}
                disabled={loading || !verifyPassword || (needsProfilePasswordSetup && securityType === 'pin' && verifyPassword.length !== 6) || (needsProfilePasswordSetup && securityType === 'password' && verifyPassword.length < 6)}
                className="flex-1 bg-slate-900 text-white py-3 rounded-lg font-medium hover:bg-slate-800 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Verifying...' : needsProfilePasswordSetup ? 'Create & Continue' : 'Verify & Continue'}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Show edit form after verification
        setIsVerified(true);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (!businessName.trim()) throw new Error('Business name is required');
      if (!ownerName.trim()) throw new Error('Owner name is required');
      if (!address.trim()) throw new Error('Business address is required');
      
      // Verify profile password before saving
      if (!savePasswordVerified) {
        if (!saveVerifyPassword) {
          throw new Error('Please enter your profile password to save changes');
        }
        const { db } = await import('./lib/database');
        const isValid = await db.verifyProfilePassword(saveVerifyPassword);
        if (!isValid) {
          throw new Error('Incorrect profile password/PIN');
        }
        setSavePasswordVerified(true);
      }

      await onSave({
        business_name: businessName.trim(),
        owner_name: ownerName.trim(),
        gstin: gstin.trim(),
        address: address.trim(),
        fssai_no: fssaiNo.trim(),
        logo_url: logoPreview || logoUrl.trim(),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Building2 className="w-6 h-6" />
            Edit Business Profile
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
              {error}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Business Name *
            </label>
            <input
              type="text"
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-900 focus:border-transparent transition-all"
              placeholder="Your Business Name"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2 flex items-center gap-1">
              <User className="w-4 h-4" />
              Owner Name *
            </label>
            <input
              type="text"
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-900 focus:border-transparent transition-all"
              placeholder="Business Owner's Full Name"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2 flex items-center gap-1">
              <MapPin className="w-4 h-4" />
              Business Address *
            </label>
            <textarea
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-900 focus:border-transparent transition-all"
              placeholder="Complete business address"
              rows={2}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2 flex items-center gap-1">
                <FileText className="w-4 h-4" />
                GSTIN
                <span className="text-slate-400 text-xs">(Optional)</span>
              </label>
              <input
                type="text"
                value={gstin}
                onChange={(e) => setGstin(e.target.value.toUpperCase())}
                className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-900 focus:border-transparent transition-all"
                placeholder="22AAAAA0000A1Z5"
                maxLength={15}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2 flex items-center gap-1">
                <FileText className="w-4 h-4" />
                FSSAI No.
                <span className="text-slate-400 text-xs">(Optional)</span>
              </label>
              <input
                type="text"
                value={fssaiNo}
                onChange={(e) => setFssaiNo(e.target.value)}
                className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-900 focus:border-transparent transition-all"
                placeholder="14 digit number"
                maxLength={14}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2 flex items-center gap-1">
              <Image className="w-4 h-4" />
              Business Logo
              <span className="text-slate-400 text-xs">(Optional)</span>
            </label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  if (file.size > 500000) {
                    setError('Image size should be less than 500KB');
                    setTimeout(() => setError(''), 3000);
                    return;
                  }
                  const reader = new FileReader();
                  reader.onloadend = () => {
                    setLogoPreview(reader.result as string);
                  };
                  reader.readAsDataURL(file);
                }
              }}
              className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-900 focus:border-transparent transition-all"
            />
            {(logoPreview || logoUrl) && (
              <div className="mt-2 flex justify-center">
                <img 
                  src={logoPreview || logoUrl} 
                  alt="Logo preview" 
                  className="h-16 object-contain rounded"
                  onError={(e) => {
                    (e.target as HTMLImageElement).style.display = 'none';
                  }}
                />
              </div>
            )}
          </div>

          {/* PIN Change Section */}
          <div className="border-t border-slate-200 pt-4 mt-4">
            <button
              type="button"
              onClick={() => {
                if (showPinChange) {
                  // Reset when closing
                  setPinChangeVerified(false);
                  setPinChangeVerifyPassword('');
                  setCurrentPin('');
                  setNewPin('');
                  setConfirmNewPin('');
                  setPinChangeError('');
                }
                setShowPinChange(!showPinChange);
              }}
              className="w-full flex items-center justify-between p-3 bg-slate-50 hover:bg-slate-100 rounded-lg transition-colors"
            >
              <div className="flex items-center gap-2">
                <Lock className="w-5 h-5 text-slate-600" />
                <span className="font-medium text-slate-700">Change PIN</span>
              </div>
              <span className="text-slate-400">{showPinChange ? '▲' : '▼'}</span>
            </button>

            {showPinChange && (
              <div className="mt-4 p-4 bg-slate-50 rounded-lg space-y-4">
                {!pinChangeVerified ? (
                  // Profile password verification for PIN change
                  <>
                    <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                      <p className="text-sm text-amber-800 mb-2">
                        <strong>Security verification:</strong> Enter your profile password to change the unlock PIN.
                      </p>
                    </div>

                    {pinChangeError && (
                      <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
                        {pinChangeError}
                      </div>
                    )}

                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        Profile {securityType === 'password' ? 'Password' : 'PIN'} *
                      </label>
                      <input
                        type="password"
                        inputMode={securityType === 'password' ? undefined : 'numeric'}
                        value={pinChangeVerifyPassword}
                        onChange={(e) => setPinChangeVerifyPassword(securityType === 'password' ? e.target.value : e.target.value.replace(/\D/g, ''))}
                        className={`w-full px-4 py-3 border-2 border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-900 focus:border-transparent transition-all ${securityType !== 'password' ? 'text-center text-xl tracking-widest' : ''}`}
                        placeholder={securityType === 'password' ? 'Enter your profile password' : 'Enter your profile PIN'}
                        autoFocus
                      />
                    </div>

                    <div className="flex gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setShowPinChange(false);
                          setPinChangeVerifyPassword('');
                          setPinChangeError('');
                        }}
                        className="flex-1 px-4 py-2 border border-slate-300 text-slate-700 rounded-lg font-medium hover:bg-slate-100 transition-all"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          setPinChangeError('');
                          if (!pinChangeVerifyPassword) {
                            setPinChangeError('Please enter your profile password');
                            return;
                          }
                          try {
                            const { db } = await import('./lib/database');
                            const isValid = await db.verifyProfilePassword(pinChangeVerifyPassword);
                            if (!isValid) {
                              setPinChangeError('Incorrect profile password/PIN');
                              return;
                            }
                            setPinChangeVerified(true);
                            setPinChangeError('');
                          } catch (err) {
                            setPinChangeError('Verification failed');
                          }
                        }}
                        disabled={!pinChangeVerifyPassword}
                        className="flex-1 bg-slate-900 text-white py-2 rounded-lg font-medium hover:bg-slate-800 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        Verify & Continue
                      </button>
                    </div>
                  </>
                ) : (
                  // PIN change form after verification
                  <>
                    {pinChangeSuccess && (
                      <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg flex items-center gap-2">
                        <span>✓</span> PIN changed successfully!
                      </div>
                    )}
                    
                    {pinChangeError && (
                      <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
                        {pinChangeError}
                      </div>
                    )}

                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        Current PIN *
                      </label>
                      <input
                        type="password"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        value={currentPin}
                        onChange={(e) => setCurrentPin(e.target.value.replace(/\D/g, ''))}
                        className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-900 focus:border-transparent transition-all text-center text-xl tracking-widest"
                        placeholder="Enter current PIN"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">
                          New PIN * <span className="text-xs text-slate-500">({newPin.length}/6)</span>
                        </label>
                        <input
                          type="password"
                          inputMode="numeric"
                          pattern="[0-9]*"
                          value={newPin}
                          onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                          className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-slate-900 focus:border-transparent transition-all text-center text-xl tracking-widest ${newPin.length === 6 ? 'border-green-500 bg-green-50' : 'border-slate-300'}`}
                          placeholder="••••••"
                          maxLength={6}
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">
                          Confirm * <span className="text-xs text-slate-500">({confirmNewPin.length}/6)</span>
                        </label>
                        <input
                          type="password"
                          inputMode="numeric"
                          pattern="[0-9]*"
                          value={confirmNewPin}
                          onChange={(e) => setConfirmNewPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                          className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-slate-900 focus:border-transparent transition-all text-center text-xl tracking-widest ${confirmNewPin.length === 6 && confirmNewPin === newPin ? 'border-green-500 bg-green-50' : confirmNewPin.length === 6 && confirmNewPin !== newPin ? 'border-red-500 bg-red-50' : 'border-slate-300'}`}
                          placeholder="••••••"
                          maxLength={6}
                    />
                  </div>
                </div>

                    <button
                      type="button"
                      onClick={handlePinChange}
                      disabled={pinChangeLoading || currentPin.length < 4 || newPin.length !== 6 || confirmNewPin.length !== 6}
                      className="w-full bg-amber-600 text-white py-3 rounded-lg font-medium hover:bg-amber-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    >
                      <Lock className="w-4 h-4" />
                      {pinChangeLoading ? 'Changing PIN...' : 'Change PIN'}
                    </button>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Profile Password Change Section */}
          <div className="border-t border-slate-200 pt-4 mt-4">
            <button
              type="button"
              onClick={() => {
                if (showProfilePasswordChange) {
                  // Reset when closing
                  setProfilePasswordChangeVerified(false);
                  setProfilePasswordChangeVerifyPassword('');
                  setCurrentProfilePassword('');
                  setNewProfilePassword('');
                  setConfirmNewProfilePassword('');
                  setProfilePasswordChangeError('');
                }
                setShowProfilePasswordChange(!showProfilePasswordChange);
              }}
              className="w-full flex items-center justify-between p-3 bg-amber-50 hover:bg-amber-100 rounded-lg transition-colors border border-amber-200"
            >
              <div className="flex items-center gap-2">
                <Lock className="w-5 h-5 text-amber-600" />
                <span className="font-medium text-amber-800">Change Profile Password/PIN</span>
              </div>
              <span className="text-amber-400">{showProfilePasswordChange ? '▲' : '▼'}</span>
            </button>
            <p className="text-xs text-slate-500 mt-1 ml-1">
              Current security: <span className="font-medium">{securityType === 'unlock_pin' ? 'Using Unlock PIN' : securityType === 'pin' ? 'Separate PIN' : 'Password'}</span>
            </p>

            {showProfilePasswordChange && (
              <div className="mt-4 p-4 bg-amber-50 rounded-lg space-y-4 border border-amber-200">
                {!profilePasswordChangeVerified ? (
                  // Profile password verification for changing profile password
                  <>
                    <div className="bg-amber-100 border border-amber-300 rounded-lg p-4">
                      <p className="text-sm text-amber-900 mb-2">
                        <strong>Security verification:</strong> Enter your current profile password to change it.
                      </p>
                    </div>

                    {profilePasswordChangeError && (
                      <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
                        {profilePasswordChangeError}
                      </div>
                    )}

                    <div>
                      <label className="block text-sm font-medium text-amber-800 mb-2">
                        Current Profile {securityType === 'password' ? 'Password' : 'PIN'} *
                      </label>
                      <input
                        type="password"
                        inputMode={securityType === 'password' ? undefined : 'numeric'}
                        value={profilePasswordChangeVerifyPassword}
                        onChange={(e) => setProfilePasswordChangeVerifyPassword(securityType === 'password' ? e.target.value : e.target.value.replace(/\D/g, ''))}
                        className={`w-full px-4 py-3 border-2 border-amber-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent transition-all ${securityType !== 'password' ? 'text-center text-xl tracking-widest' : ''}`}
                        placeholder={securityType === 'password' ? 'Enter your profile password' : 'Enter your profile PIN'}
                        autoFocus
                      />
                    </div>

                    <div className="flex gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setShowProfilePasswordChange(false);
                          setProfilePasswordChangeVerifyPassword('');
                          setProfilePasswordChangeError('');
                        }}
                        className="flex-1 px-4 py-2 border border-amber-400 text-amber-800 rounded-lg font-medium hover:bg-amber-100 transition-all"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          setProfilePasswordChangeError('');
                          if (!profilePasswordChangeVerifyPassword) {
                            setProfilePasswordChangeError('Please enter your current profile password');
                            return;
                          }
                          try {
                            const { db } = await import('./lib/database');
                            const isValid = await db.verifyProfilePassword(profilePasswordChangeVerifyPassword);
                            if (!isValid) {
                              setProfilePasswordChangeError('Incorrect profile password/PIN');
                              return;
                            }
                            setProfilePasswordChangeVerified(true);
                            setProfilePasswordChangeError('');
                          } catch (err) {
                            setProfilePasswordChangeError('Verification failed');
                          }
                        }}
                        disabled={!profilePasswordChangeVerifyPassword}
                        className="flex-1 bg-amber-600 text-white py-2 rounded-lg font-medium hover:bg-amber-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        Verify & Continue
                      </button>
                    </div>
                  </>
                ) : (
                  // Profile password change form after verification
                  <>
                    {profilePasswordChangeSuccess && (
                      <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg flex items-center gap-2">
                        <span>✓</span> Profile password changed successfully!
                      </div>
                    )}
                    
                    {profilePasswordChangeError && (
                      <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
                        {profilePasswordChangeError}
                      </div>
                    )}

                    <div>
                      <label className="block text-sm font-medium text-amber-800 mb-2">
                        Current Profile Password/PIN *
                      </label>
                      <input
                        type="password"
                        value={currentProfilePassword}
                        onChange={(e) => setCurrentProfilePassword(e.target.value)}
                        className="w-full px-4 py-3 border border-amber-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent transition-all"
                        placeholder="Enter current password/PIN"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-amber-800 mb-2">
                        New Security Type
                      </label>
                      <div className="flex gap-3">
                        <label className="flex items-center gap-2 p-2 border border-amber-300 rounded-lg cursor-pointer hover:bg-amber-100 flex-1">
                          <input
                            type="radio"
                            value="pin"
                            checked={newSecurityType === 'pin'}
                            onChange={() => setNewSecurityType('pin')}
                            className="w-4 h-4"
                          />
                          <span className="text-sm">6-digit PIN</span>
                    </label>
                    <label className="flex items-center gap-2 p-2 border border-amber-300 rounded-lg cursor-pointer hover:bg-amber-100 flex-1">
                      <input
                        type="radio"
                        value="password"
                        checked={newSecurityType === 'password'}
                        onChange={() => setNewSecurityType('password')}
                        className="w-4 h-4"
                      />
                      <span className="text-sm">Password</span>
                    </label>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-amber-800 mb-2">
                      New {newSecurityType === 'pin' ? 'PIN' : 'Password'} *
                    </label>
                    <input
                      type="password"
                      inputMode={newSecurityType === 'pin' ? 'numeric' : undefined}
                      value={newProfilePassword}
                      onChange={(e) => setNewProfilePassword(newSecurityType === 'pin' ? e.target.value.replace(/\D/g, '').slice(0, 6) : e.target.value)}
                      className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent transition-all ${newSecurityType === 'pin' ? 'text-center text-xl tracking-widest' : ''}`}
                      placeholder={newSecurityType === 'pin' ? '6 digits' : 'Min 6 characters'}
                      maxLength={newSecurityType === 'pin' ? 6 : undefined}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-amber-800 mb-2">
                      Confirm *
                    </label>
                    <input
                      type="password"
                      inputMode={newSecurityType === 'pin' ? 'numeric' : undefined}
                      value={confirmNewProfilePassword}
                      onChange={(e) => setConfirmNewProfilePassword(newSecurityType === 'pin' ? e.target.value.replace(/\D/g, '').slice(0, 6) : e.target.value)}
                      className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent transition-all ${newSecurityType === 'pin' ? 'text-center text-xl tracking-widest' : ''} ${confirmNewProfilePassword && confirmNewProfilePassword === newProfilePassword ? 'border-green-500 bg-green-50' : confirmNewProfilePassword && confirmNewProfilePassword !== newProfilePassword ? 'border-red-500 bg-red-50' : 'border-amber-300'}`}
                      placeholder="Confirm"
                      maxLength={newSecurityType === 'pin' ? 6 : undefined}
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={async () => {
                    setProfilePasswordChangeError('');
                    setProfilePasswordChangeSuccess(false);
                    
                    if (!currentProfilePassword) {
                      setProfilePasswordChangeError('Please enter your current password/PIN');
                      return;
                    }
                    if (newSecurityType === 'pin' && newProfilePassword.length !== 6) {
                      setProfilePasswordChangeError('New PIN must be 6 digits');
                      return;
                    }
                    if (newSecurityType === 'password' && newProfilePassword.length < 6) {
                      setProfilePasswordChangeError('New password must be at least 6 characters');
                      return;
                    }
                    if (newProfilePassword !== confirmNewProfilePassword) {
                      setProfilePasswordChangeError('New passwords do not match');
                      return;
                    }

                    setProfilePasswordChangeLoading(true);
                    try {
                      const { db } = await import('./lib/database');
                      const success = await db.changeProfilePassword(currentProfilePassword, newProfilePassword, newSecurityType);
                      if (success) {
                        setProfilePasswordChangeSuccess(true);
                        setCurrentProfilePassword('');
                        setNewProfilePassword('');
                        setConfirmNewProfilePassword('');
                        setSecurityType(newSecurityType);
                        setTimeout(() => {
                          setShowProfilePasswordChange(false);
                          setProfilePasswordChangeSuccess(false);
                          setProfilePasswordChangeVerified(false);
                          setProfilePasswordChangeVerifyPassword('');
                        }, 2000);
                      } else {
                        setProfilePasswordChangeError('Current password/PIN is incorrect');
                      }
                    } catch (err) {
                      setProfilePasswordChangeError('Failed to change profile password');
                    } finally {
                      setProfilePasswordChangeLoading(false);
                    }
                  }}
                  disabled={profilePasswordChangeLoading || !currentProfilePassword || !newProfilePassword || !confirmNewProfilePassword}
                  className="w-full bg-amber-600 text-white py-3 rounded-lg font-medium hover:bg-amber-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  <Lock className="w-4 h-4" />
                  {profilePasswordChangeLoading ? 'Changing...' : 'Change Profile Password'}
                </button>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Profile Password Verification for Saving Changes */}
          <div className="border-t border-slate-200 pt-4 mt-4">
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
              <label className="block text-sm font-medium text-amber-800 mb-2 flex items-center gap-2">
                <Lock className="w-4 h-4" />
                Profile {securityType === 'password' ? 'Password' : 'PIN'} to Save Changes *
              </label>
              <p className="text-xs text-amber-600 mb-2">
                Enter your profile {securityType === 'password' ? 'password' : 'PIN'} to confirm and save changes to business details
              </p>
              <input
                type="password"
                inputMode={securityType === 'password' ? undefined : 'numeric'}
                value={saveVerifyPassword}
                onChange={(e) => {
                  setSaveVerifyPassword(securityType === 'password' ? e.target.value : e.target.value.replace(/\D/g, ''));
                  setSavePasswordVerified(false);
                }}
                className={`w-full px-4 py-3 border-2 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent transition-all ${securityType !== 'password' ? 'text-center text-xl tracking-widest' : ''} ${savePasswordVerified ? 'border-green-500 bg-green-50' : 'border-amber-300 bg-white'}`}
                placeholder={securityType === 'password' ? 'Enter profile password' : 'Enter profile PIN'}
              />
              {savePasswordVerified && (
                <p className="text-green-600 text-sm mt-2 flex items-center gap-1">
                  <span>✓</span> Verified
                </p>
              )}
            </div>
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-3 border border-slate-300 text-slate-700 rounded-lg font-medium hover:bg-slate-50 transition-all"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || !saveVerifyPassword}
              className="flex-1 bg-slate-900 text-white py-3 rounded-lg font-medium hover:bg-slate-800 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function AppContent() {
  const { isAuthenticated, loading, logout, businessProfile, updateBusinessProfile, isFirstSetup } = useAuth();
  const [currentPage, setCurrentPage] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarMinimized, setSidebarMinimized] = useState(false);
  const [showEditProfile, setShowEditProfile] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-slate-900"></div>
      </div>
    );
  }

  // First time setup - no business profile exists
  if (isFirstSetup) {
    return <BusinessProfileSetup />;
  }

  // Business exists but not logged in - show PIN login
  if (!isAuthenticated) {
    return <Auth />;
  }

  const navigation = [
    { id: 'dashboard', name: 'Dashboard', icon: LayoutDashboard },
    { id: 'pos', name: 'Point of Sale', icon: ShoppingCart },
    { id: 'inventory', name: 'Inventory', icon: Package },
    { id: 'sales', name: 'Sales & Reports', icon: TrendingUp },
    { id: 'credit', name: 'Credit Sales', icon: CreditCard },
  ];

  const renderPage = () => {
    switch (currentPage) {
      case 'dashboard':
        return <Dashboard onNavigate={setCurrentPage} />;
      case 'pos':
        return <POS />;
      case 'inventory':
        return <Inventory />;
      case 'sales':
        return <Sales />;
      case 'credit':
        return <CreditManagement />;
      default:
        return <Dashboard onNavigate={setCurrentPage} />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="lg:hidden fixed top-0 left-0 right-0 z-40 bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <img src="icon.png" alt="Logo" className="w-10 h-10 object-contain bg-slate-900 rounded-lg p-1" />
          <span className="font-bold text-slate-900">POS System</span>
        </div>
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
        >
          {sidebarOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      <div className={`fixed inset-y-0 left-0 z-50 bg-white border-r border-slate-200 transform transition-all duration-300 ease-in-out lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} ${sidebarMinimized ? 'lg:w-20' : 'lg:w-64'} w-64`}>
        <div className="flex flex-col h-full">
          <div className={`border-b border-slate-200 ${sidebarMinimized ? 'p-4' : 'p-6'}`}>
            {sidebarMinimized ? (
              <div className="flex flex-col items-center gap-3">
                <img src="icon.png" alt="Logo" className="w-12 h-12 object-contain" />
                <button
                  onClick={() => setSidebarMinimized(!sidebarMinimized)}
                  className="p-1.5 hover:bg-slate-100 rounded-lg transition-colors"
                  title="Expand sidebar"
                >
                  <Menu className="w-4 h-4 text-slate-600" />
                </button>
              </div>
            ) : (
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <img src="icon.png" alt="Logo" className="w-12 h-12 object-contain" />
                  <div>
                    <h1 className="font-bold text-slate-900 text-lg">POS System</h1>
                    <p className="text-xs text-slate-600">Business Management</p>
                  </div>
                </div>
                <button
                  onClick={() => setSidebarMinimized(!sidebarMinimized)}
                  className="hidden lg:block p-1.5 hover:bg-slate-100 rounded-lg transition-colors flex-shrink-0"
                  title="Minimize sidebar"
                >
                  <Menu className="w-4 h-4 text-slate-600" />
                </button>
              </div>
            )}
          </div>

          <nav className="flex-1 p-4 space-y-2">
            {navigation.map((item) => {
              const Icon = item.icon;
              const isActive = currentPage === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setCurrentPage(item.id);
                    setSidebarOpen(false);
                  }}
                  className={`w-full flex items-center rounded-lg transition-all ${
                    sidebarMinimized ? 'justify-center p-3' : 'gap-3 px-4 py-3'
                  } ${
                    isActive
                      ? 'bg-slate-900 text-white shadow-lg'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                  title={sidebarMinimized ? item.name : ''}
                >
                  <Icon className="w-5 h-5" />
                  {!sidebarMinimized && <span className="font-medium">{item.name}</span>}
                </button>
              );
            })}
          </nav>

          <div className="p-4 border-t border-slate-200">
            {!sidebarMinimized && (
              <div className="mb-3 p-3 bg-slate-50 rounded-lg">
                {businessProfile ? (
                  <div className="flex items-start gap-2">
                    {businessProfile.logo_url ? (
                      <img 
                        src={businessProfile.logo_url} 
                        alt="Logo" 
                        className="w-10 h-10 object-contain rounded"
                        onError={(e) => {
                          (e.target as HTMLImageElement).style.display = 'none';
                        }}
                      />
                    ) : (
                      <div className="w-10 h-10 bg-slate-200 rounded flex items-center justify-center flex-shrink-0">
                        <Building2 className="w-5 h-5 text-slate-500" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-slate-900 truncate">{businessProfile.business_name}</p>
                      <p className="text-xs text-slate-600 truncate">{businessProfile.owner_name}</p>
                      {businessProfile.gstin && (
                        <p className="text-xs text-slate-500 truncate">GSTIN: {businessProfile.gstin}</p>
                      )}
                    </div>
                    <button
                      onClick={() => setShowEditProfile(true)}
                      className="p-1.5 hover:bg-slate-200 rounded transition-colors flex-shrink-0"
                      title="Edit Business Profile"
                    >
                      <Edit3 className="w-4 h-4 text-slate-600" />
                    </button>
                  </div>
                ) : (
                  <>
                    <p className="text-xs text-slate-600 mb-1">Business</p>
                    <p className="text-sm font-medium text-slate-900 truncate">Not configured</p>
                  </>
                )}
              </div>
            )}
            <button
              onClick={logout}
              className={`w-full flex items-center rounded-lg transition-all text-red-600 hover:bg-red-50 ${
                sidebarMinimized ? 'justify-center p-3' : 'gap-3 px-4 py-3'
              }`}
              title={sidebarMinimized ? 'Lock' : ''}
            >
              <LogOut className="w-5 h-5" />
              {!sidebarMinimized && <span className="font-medium">Lock</span>}
            </button>
          </div>
        </div>
      </div>

      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <div className={`pt-16 lg:pt-0 transition-all duration-300 ${sidebarMinimized ? 'lg:pl-20' : 'lg:pl-64'}`}>
        <main className="p-6 lg:p-8">
          {renderPage()}
        </main>
      </div>

      {/* Edit Business Profile Modal */}
      {showEditProfile && businessProfile && (
        <EditProfileModal
          businessProfile={businessProfile}
          onClose={() => setShowEditProfile(false)}
          onSave={async (data) => {
            await updateBusinessProfile(data);
            setShowEditProfile(false);
          }}
        />
      )}
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
