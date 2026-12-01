import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Calendar,
  Clock,
  Zap,
  Car,
  ShieldCheck,
  CheckCircle,
  QrCode,
  Tag,
  AlertCircle,
  Copy,
  Sparkles,
  CreditCard,
  Smartphone,
  Building,
  Lock,
  Check,
  ShieldAlert,
  ChevronRight,
  Receipt,
  RefreshCw
} from 'lucide-react';
import confetti from 'canvas-confetti';
import QRCode from 'qrcode';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

const BANKS = [
  { id: 'HDFC Bank', color: '#004b8d', short: 'HDFC' },
  { id: 'State Bank of India (SBI)', color: '#22409a', short: 'SBI' },
  { id: 'ICICI Bank', color: '#ae282e', short: 'ICICI' },
  { id: 'Axis Bank', color: '#97144d', short: 'AXIS' },
  { id: 'Kotak Mahindra Bank', color: '#ed1c24', short: 'KOTAK' },
  { id: 'Telangana Grameena Bank', color: '#0f766e', short: 'TGB' }
];

const UPI_APPS = [
  { id: 'PhonePe', color: '#5f259f', glyph: 'पे' },
  { id: 'Google Pay', color: '#1a73e8', glyph: 'G' },
  { id: 'Paytm', color: '#00baf2', glyph: 'P' },
  { id: 'BHIM', color: '#f57c00', glyph: 'B' }
];

const formatCardNumber = (value) =>
  value
    .replace(/\D/g, '')
    .slice(0, 16)
    .replace(/(.{4})/g, '$1 ')
    .trim();

const formatExpiry = (value) => {
  const digits = value.replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
};

const luhnValid = (digits) => {
  if (digits.length < 13) return false;
  let sum = 0;
  let double = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let n = parseInt(digits[i], 10);
    if (double) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    double = !double;
  }
  return sum % 10 === 0;
};

const detectBrand = (digits) => {
  if (/^4/.test(digits)) return 'VISA';
  if (/^5[1-5]/.test(digits) || /^2[2-7]/.test(digits)) return 'Mastercard';
  if (/^6/.test(digits)) return 'RuPay';
  if (/^3[47]/.test(digits)) return 'Amex';
  return 'CARD';
};

const detectBankFromBin = (digits) => {
  if (!digits) return null;
  if (/^4/.test(digits)) return 'HDFC Bank';
  if (/^5[1-5]/.test(digits)) return 'ICICI Bank';
  if (/^6/.test(digits)) return 'State Bank of India (SBI)';
  return null;
};

const generateOtp = () => String(Math.floor(100000 + Math.random() * 900000));

const makeReference = (prefix) =>
  prefix + '-' + Date.now().toString(36).toUpperCase() + Math.floor(10 + Math.random() * 89);

export const BookingModal = ({ isOpen, onClose, station, onBookingSuccess }) => {
  const { user, vehicles, activeVehicle } = useAuth();
  const { t } = useLanguage();

  // Booking details
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [startTime, setStartTime] = useState('14:00');
  const [endTime, setEndTime] = useState('15:00');
  const [connectorType, setConnectorType] = useState('CCS-II DC');
  const [kwh, setKwh] = useState('30');
  const [selectedVehicleId, setSelectedVehicleId] = useState('');
  const [couponCode, setCouponCode] = useState('');
  const [appliedDiscount, setAppliedDiscount] = useState(0);
  const [couponStatus, setCouponStatus] = useState('');

  // Checkout steps
  const [checkoutStep, setCheckoutStep] = useState('config');
  const [paymentMethod, setPaymentMethod] = useState('UPI');

  // UPI
  const [vpaId, setVpaId] = useState('');
  const [upiQrDataUrl, setUpiQrDataUrl] = useState('');
  const [upiCountdown, setUpiCountdown] = useState(299);
  const [isVerifyingUpi, setIsVerifyingUpi] = useState(false);
  const [upiApp, setUpiApp] = useState('PhonePe');
  const [upiRef, setUpiRef] = useState('');
  const [copiedUpi, setCopiedUpi] = useState(false);

  // Card
  const [cardNumber, setCardNumber] = useState('');
  const [cardHolder, setCardHolder] = useState(user?.name || '');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [selectedBank, setSelectedBank] = useState('HDFC Bank');
  const [cardError, setCardError] = useState('');

  // Net banking
  const [netBank, setNetBank] = useState('State Bank of India (SBI)');
  const [netCustomerId, setNetCustomerId] = useState('');

  // Bank OTP
  const [bankOtp, setBankOtp] = useState('');
  const [generatedOtp, setGeneratedOtp] = useState('');
  const [otpError, setOtpError] = useState('');
  const [otpPurpose, setOtpPurpose] = useState('card');
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);

  // Result
  const [bookingPass, setBookingPass] = useState(null);
  const [txnReceipt, setTxnReceipt] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingLabel, setProcessingLabel] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const timerRef = useRef(null);

  // Sync active vehicle
  useEffect(() => {
    if (activeVehicle) {
      setSelectedVehicleId(activeVehicle.id);
      if (activeVehicle.connector_type) setConnectorType(activeVehicle.connector_type);
    } else if (vehicles.length > 0) {
      setSelectedVehicleId(vehicles[0].id);
      setConnectorType(vehicles[0].connector_type);
    }
  }, [activeVehicle, vehicles]);

  // Pricing
  const hour = parseInt(startTime.split(':')[0], 10);
  const isOffPeak = hour >= 23 || hour < 6;
  const isPeak = hour >= 18 && hour < 22;

  let baseRate = station?.tariff_inr_per_kwh || 19.5;
  if (connectorType === 'CCS-II DC' && station?.ccs2_rate) baseRate = station.ccs2_rate;
  else if (connectorType === 'Type-2 AC' && station?.type2_rate) baseRate = station.type2_rate;
  else if (connectorType === 'LECCS' && station?.leccs_rate) baseRate = station.leccs_rate;
  else if (connectorType === 'Bharat DC-001' && station?.bharat_rate) baseRate = station.bharat_rate;

  let applicableRate = baseRate;
  if (isOffPeak) applicableRate = station?.off_peak_rate || baseRate * 0.75;
  else if (isPeak) applicableRate = station?.peak_rate || baseRate * 1.2;

  const energyKwh = parseFloat(kwh) || 0;
  const grossCost = energyKwh * applicableRate;
  const totalAmount = Math.max(0, grossCost - appliedDiscount);

  // Dynamic UPI QR for the exact amount
  useEffect(() => {
    if (checkoutStep === 'upi_qr') {
      const upiString = `upi://pay?pa=tsredco.ev@hdfcbank&pn=Telangana%20EV%20Portal&am=${totalAmount.toFixed(
        2
      )}&cu=INR&tn=${upiRef || 'ChargingSlot' + (station?.station_id || '')}`;
      QRCode.toDataURL(upiString, {
        width: 280,
        margin: 2,
        color: { dark: '#0f172a', light: '#ffffff' }
      })
        .then((url) => setUpiQrDataUrl(url))
        .catch(console.error);
    }
  }, [checkoutStep, totalAmount, upiRef, station]);

  // UPI payment window countdown
  useEffect(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (checkoutStep === 'upi_qr') {
      timerRef.current = setInterval(() => {
        setUpiCountdown((prev) => (prev > 0 ? prev - 1 : 0));
      }, 1000);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [checkoutStep]);

  if (!isOpen || !station) return null;

  const formatCountdown = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handleApplyCoupon = () => {
    const code = couponCode.toUpperCase().trim();
    if (code === 'TELANGANA_EV') {
      setAppliedDiscount(Math.min(grossCost * 0.15, 100));
      setCouponStatus('TELANGANA_EV applied — 15% state EV rebate');
    } else if (code === 'NIGHT_CHARGE') {
      setAppliedDiscount(Math.min(grossCost * 0.25, 150));
      setCouponStatus('NIGHT_CHARGE applied — 25% night charging bonus');
    } else if (code === 'WEEKEND_DRIVE') {
      setAppliedDiscount(Math.min(grossCost * 0.1, 75));
      setCouponStatus('WEEKEND_DRIVE applied — 10% highway discount');
    } else {
      setCouponStatus('Invalid coupon code');
      setAppliedDiscount(0);
    }
  };

  const openUpi = () => {
    setPaymentMethod('UPI');
    setUpiRef(makeReference('UPI'));
    setUpiCountdown(299);
    setUpiQrDataUrl('');
    setCheckoutStep('upi_qr');
  };

  const openCard = () => {
    setPaymentMethod('CARD');
    setCardError('');
    setBanksDefaultForCard();
    setCheckoutStep('card_form');
  };

  const setBanksDefaultForCard = () => {
    const detected = detectBankFromBin(cardNumber.replace(/\s/g, ''));
    if (detected) setSelectedBank(detected);
  };

  const openNetBanking = () => {
    setPaymentMethod('NETBANKING');
    setCheckoutStep('netbanking');
  };

  const cardDigits = cardNumber.replace(/\s/g, '');

  const validateCard = () => {
    if (!luhnValid(cardDigits)) return 'Enter a valid card number (13–16 digits).';
    if (!cardHolder.trim() || cardHolder.trim().length < 3) return 'Enter the cardholder name as printed on the card.';
    const match = cardExpiry.match(/^(\d{2})\/(\d{2})$/);
    if (!match) return 'Enter the expiry date as MM/YY.';
    const month = parseInt(match[1], 10);
    const year = 2000 + parseInt(match[2], 10);
    if (month < 1 || month > 12) return 'Expiry month must be between 01 and 12.';
    const now = new Date();
    const expiryEnd = new Date(year, month, 1);
    if (expiryEnd <= now) return 'This card has expired.';
    if (!/^\d{3,4}$/.test(cardCvv)) return 'Enter the 3-digit CVV printed on the back of the card.';
    return '';
  };

  const handleCardSubmit = (e) => {
    e.preventDefault();
    const error = validateCard();
    if (error) {
      setCardError(error);
      return;
    }
    setCardError('');
    setOtpPurpose('card');
    setGeneratedOtp(generateOtp());
    setBankOtp('');
    setOtpError('');
    setCheckoutStep('bank_otp');
  };

  const handleNetBankingSubmit = (e) => {
    e.preventDefault();
    if (!/^[A-Za-z0-9]{6,20}$/.test(netCustomerId.trim())) {
      setErrorMsg('Enter your net banking customer ID (6–20 letters or digits).');
      return;
    }
    setErrorMsg('');
    setOtpPurpose('netbanking');
    setGeneratedOtp(generateOtp());
    setBankOtp('');
    setOtpError('');
    setCheckoutStep('bank_otp');
  };

  // Finalize booking on backend
  const executeBooking = async (gatewayMethod, receipt) => {
    setIsProcessing(true);
    setProcessingLabel('Authorising payment with bank…');
    setErrorMsg('');
    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('tg_ev_token')}`
        },
        body: JSON.stringify({
          station_id: station.station_id,
          vehicle_id: selectedVehicleId || null,
          booking_date: date,
          start_time: startTime,
          end_time: endTime,
          connector_type: connectorType,
          estimated_kwh: energyKwh,
          payment_method: gatewayMethod || paymentMethod,
          coupon_code: couponCode
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to complete booking');

      setProcessingLabel('Confirming slot and generating pass…');
      setBookingPass(data.booking);
      setTxnReceipt(
        receipt || {
          reference: makeReference(paymentMethod === 'UPI' ? 'UPI' : 'TXN'),
          method: gatewayMethod || paymentMethod,
          amount: totalAmount,
          at: new Date()
        }
      );
      setCheckoutStep('success');
      confetti({ particleCount: 110, spread: 75, origin: { y: 0.6 } });

      if (onBookingSuccess) onBookingSuccess(data.booking);
    } catch (err) {
      setErrorMsg(err.message);
      setCheckoutStep('payment_select');
    } finally {
      setIsProcessing(false);
      setIsVerifyingUpi(false);
      setIsVerifyingOtp(false);
    }
  };

  const handleUpiPaid = () => {
    if (isVerifyingUpi) return;
    setIsVerifyingUpi(true);
    setTimeout(() => {
      executeBooking(`UPI • ${upiApp}`, {
        reference: upiRef,
        method: `${upiApp} UPI`,
        amount: totalAmount,
        at: new Date()
      });
    }, 2200);
  };

  const handleVpaPay = (e) => {
    e.preventDefault();
    if (!/^[\w.\-]{2,}@[a-zA-Z]{2,}$/.test(vpaId.trim())) {
      setErrorMsg('Enter a valid UPI ID, for example 9849012345@ybl or name@okhdfcbank.');
      return;
    }
    setErrorMsg('');
    setIsVerifyingUpi(true);
    setTimeout(() => {
      executeBooking(`UPI • ${vpaId.trim()}`, {
        reference: upiRef,
        method: `UPI (${vpaId.trim()})`,
        amount: totalAmount,
        at: new Date()
      });
    }, 2200);
  };

  const handleVerifyOtp = (e) => {
    e.preventDefault();
    if (bankOtp.trim() !== generatedOtp) {
      setOtpError('Incorrect OTP. Please enter the 6-digit code sent by your bank.');
      return;
    }
    setOtpError('');
    setIsVerifyingOtp(true);

    if (otpPurpose === 'netbanking') {
      setTimeout(() => {
        executeBooking(`${netBank} Net Banking`, {
          reference: makeReference('NB'),
          method: `Net Banking • ${netBank}`,
          amount: totalAmount,
          at: new Date()
        });
      }, 1600);
      return;
    }

    setTimeout(() => {
      executeBooking(`Card • ${selectedBank} •••• ${cardDigits.slice(-4)}`, {
        reference: makeReference('CARD'),
        method: `${detectBrand(cardDigits)} • ${selectedBank} •••• ${cardDigits.slice(-4)}`,
        amount: totalAmount,
        at: new Date()
      });
    }, 1600);
  };

  const copyUpiId = async () => {
    try {
      await navigator.clipboard.writeText('tsredco.ev@hdfcbank');
      setCopiedUpi(true);
      setTimeout(() => setCopiedUpi(false), 2000);
    } catch (e) {
      setCopiedUpi(false);
    }
  };

  const continueToPayment = () => {
    if (!String(kwh).trim() || energyKwh <= 0) {
      setErrorMsg('Enter the estimated energy in kWh (greater than 0).');
      return;
    }
    setErrorMsg('');
    setCheckoutStep('payment_select');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-in fade-in overflow-y-auto">
      <div className="bg-slate-900 border border-slate-700 w-full max-w-xl rounded-3xl shadow-2xl overflow-hidden my-6">

        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 p-5 text-white flex items-center justify-between shadow-lg">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center shadow-inner">
              <Zap className="w-6 h-6 text-white stroke-[2.5]" />
            </div>
            <div>
              <h3 className="font-black text-lg">
                {checkoutStep === 'success'
                  ? t('booking_success')
                  : checkoutStep === 'upi_qr'
                  ? `${upiApp} / UPI Checkout`
                  : checkoutStep === 'card_form'
                  ? 'Debit / Credit Card Checkout'
                  : checkoutStep === 'netbanking'
                  ? 'Net Banking Checkout'
                  : checkoutStep === 'bank_otp'
                  ? 'Bank 3D-Secure Verification'
                  : t('slot_booking_title')}
              </h3>
              <p className="text-xs text-emerald-100 font-medium">
                {station.station_name} • {station.area}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-xl text-white/80 hover:text-white hover:bg-black/20 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">

          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* STEP 1: CONFIGURE */}
          {checkoutStep === 'config' && (
            <div className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-200 mb-1.5 flex items-center gap-1.5">
                  <Car className="w-4 h-4 text-emerald-400" />
                  <span>{t('select_vehicle')}</span>
                </label>
                <select
                  value={selectedVehicleId}
                  onChange={(e) => {
                    setSelectedVehicleId(e.target.value);
                    const v = vehicles.find((veh) => String(veh.id) === e.target.value);
                    if (v && v.connector_type) setConnectorType(v.connector_type);
                  }}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2.5 text-slate-100 font-medium focus:outline-none focus:border-emerald-500"
                >
                  {vehicles.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.vehicle_name} ({v.vehicle_type} • {v.battery_capacity_kwh} kWh • {v.connector_type})
                    </option>
                  ))}
                  {vehicles.length === 0 && <option value="">Default 4W EV (Tata Nexon EV Max)</option>}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-300 mb-1">{t('select_date')}</label>
                  <input
                    type="date"
                    required
                    min={new Date().toISOString().split('T')[0]}
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-slate-100 font-medium focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">{t('start_time')}</label>
                  <input
                    type="time"
                    required
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-slate-100 font-medium focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">{t('end_time')}</label>
                  <input
                    type="time"
                    required
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-slate-100 font-medium focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              {isOffPeak && (
                <div className="p-3.5 rounded-xl bg-teal-500/10 border border-teal-500/40 text-teal-300 flex items-center gap-2.5">
                  <Sparkles className="w-4 h-4 text-teal-400 shrink-0" />
                  <span>
                    <strong>{t('off_peak_badge')}:</strong> rate discounted to ₹{applicableRate.toFixed(2)}/kWh
                  </span>
                </div>
              )}

              {isPeak && (
                <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/40 text-amber-300 flex items-center gap-2.5">
                  <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>
                    <strong>{t('peak_badge')}:</strong> commercial surge rate is ₹{applicableRate.toFixed(2)}/kWh
                  </span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-300 mb-1">{t('select_connector')}</label>
                  <select
                    value={connectorType}
                    onChange={(e) => setConnectorType(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-slate-100 font-medium focus:outline-none focus:border-emerald-500"
                  >
                    <option value="CCS-II DC">CCS-II DC (60kW Fast)</option>
                    <option value="Type-2 AC">Type-2 AC (22kW Standard)</option>
                    <option value="LECCS">LECCS (2W/3W Fast)</option>
                    <option value="Bharat DC-001">Bharat DC-001 (15kW)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">{t('energy_needed')}</label>
                  <input
                    type="number"
                    step="1"
                    min="1"
                    required
                    value={kwh}
                    onChange={(e) => setKwh(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-slate-100 font-medium focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-300 mb-1">{t('coupon_code')}</label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Tag className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value)}
                      placeholder="TELANGANA_EV or NIGHT_CHARGE"
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl pl-8 pr-3 py-1.5 uppercase font-mono text-slate-100 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleApplyCoupon}
                    className="px-4 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-emerald-400 font-bold border border-slate-700 transition-colors"
                  >
                    {t('apply_coupon')}
                  </button>
                </div>
                {couponStatus && (
                  <p className={`text-[11px] mt-1 font-medium ${appliedDiscount > 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {couponStatus}
                  </p>
                )}
              </div>

              <div className="p-4 rounded-2xl bg-slate-850 border border-slate-700/80 space-y-2">
                <div className="flex justify-between text-slate-400">
                  <span>Unit tariff</span>
                  <span>₹{applicableRate.toFixed(2)} / kWh</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Energy ({energyKwh} kWh)</span>
                  <span>₹{grossCost.toFixed(2)}</span>
                </div>
                {appliedDiscount > 0 && (
                  <div className="flex justify-between text-emerald-400 font-semibold">
                    <span>Coupon discount</span>
                    <span>- ₹{appliedDiscount.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between text-white font-extrabold text-sm pt-2 border-t border-slate-700">
                  <span>{t('total_pay')}</span>
                  <span className="text-emerald-400 text-base">₹{totalAmount.toFixed(2)}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={continueToPayment}
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-slate-950 font-black text-sm shadow-xl shadow-emerald-500/25 transition-all flex items-center justify-center gap-2"
              >
                <span>Proceed to Pay ₹{totalAmount.toFixed(2)}</span>
                <ChevronRight className="w-4 h-4 stroke-[3]" />
              </button>
            </div>
          )}

          {/* STEP 2: PAYMENT METHOD */}
          {checkoutStep === 'payment_select' && (
            <div className="space-y-4 text-xs">
              <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                <span className="font-bold text-sm text-white">{t('select_payment_method')}</span>
                <button onClick={() => setCheckoutStep('config')} className="text-slate-400 hover:text-white">
                  Back
                </button>
              </div>

              <div className="space-y-3">
                <button type="button" onClick={openUpi} className="w-full text-left p-4 rounded-2xl bg-gradient-to-r from-purple-950/40 to-slate-850 border border-purple-500/40 hover:border-purple-400 transition-all flex items-center justify-between group">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#5f259f] text-white flex items-center justify-center font-bold text-sm shadow-md">
                      पे
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-white flex items-center gap-2">
                        <span>PhonePe / Google Pay / BHIM UPI</span>
                        <span className="text-[10px] bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded font-bold">Fastest</span>
                      </h4>
                      <p className="text-[11px] text-slate-400">Scan a live QR for ₹{totalAmount.toFixed(2)} or pay by UPI ID</p>
                    </div>
                  </div>
                  <ChevronRight className="w-5 h-5 text-slate-400 group-hover:text-purple-400" />
                </button>

                <button type="button" onClick={openCard} className="w-full text-left p-4 rounded-2xl bg-slate-850 border border-slate-700 hover:border-emerald-500 transition-all flex items-center justify-between group">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                      <CreditCard className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-white">Debit / Credit Card</h4>
                      <p className="text-[11px] text-slate-400">Visa, Mastercard, RuPay with bank 3D-Secure OTP</p>
                    </div>
                  </div>
                  <ChevronRight className="w-5 h-5 text-slate-400 group-hover:text-emerald-400" />
                </button>

                <button type="button" onClick={openNetBanking} className="w-full text-left p-4 rounded-2xl bg-slate-850 border border-slate-700 hover:border-teal-500 transition-all flex items-center justify-between group">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-teal-500/20 text-teal-400 flex items-center justify-center">
                      <Building className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-white">Net Banking</h4>
                      <p className="text-[11px] text-slate-400">SBI, HDFC, ICICI, Axis, Kotak, Telangana Grameena Bank</p>
                    </div>
                  </div>
                  <ChevronRight className="w-5 h-5 text-slate-400 group-hover:text-teal-400" />
                </button>
              </div>

              <div className="pt-2 flex items-center justify-center gap-2 text-slate-400 text-[11px]">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>Payments are processed over a 256-bit encrypted gateway (TSREDCO)</span>
              </div>
            </div>
          )}

          {/* STEP 3A: UPI SCANNER */}
          {checkoutStep === 'upi_qr' && (
            <div className="space-y-4 text-center text-xs">
              <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                <span className="font-bold text-xs uppercase tracking-wider text-slate-400">{upiApp} / UPI</span>
                <span className={`font-mono font-bold ${upiCountdown < 60 ? 'text-rose-400' : 'text-amber-400'}`}>
                  Expires in {formatCountdown(upiCountdown)}
                </span>
              </div>

              <div className="space-y-1">
                <span className="text-slate-400 text-xs">Amount payable</span>
                <div className="text-2xl font-black text-emerald-400">₹{totalAmount.toFixed(2)}</div>
                <p className="text-[11px] text-slate-400">
                  Merchant: <strong>TSREDCO Electric Vehicle Network</strong>
                </p>
                <p className="text-[10px] text-slate-500 font-mono">Ref: {upiRef}</p>
              </div>

              <div className="flex items-center justify-center gap-2">
                {UPI_APPS.map((app) => (
                  <button
                    key={app.id}
                    type="button"
                    onClick={() => setUpiApp(app.id)}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-all ${
                      upiApp === app.id
                        ? 'border-emerald-500 bg-emerald-500/15 text-white'
                        : 'border-slate-700 bg-slate-800 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    <span className="inline-block w-2 h-2 rounded-full mr-1.5" style={{ backgroundColor: app.color }} />
                    {app.id}
                  </button>
                ))}
              </div>

              <div className="p-4 bg-white rounded-2xl inline-block shadow-2xl mx-auto border-4" style={{ borderColor: UPI_APPS.find((a) => a.id === upiApp)?.color || '#5f259f' }}>
                {upiQrDataUrl ? (
                  <img src={upiQrDataUrl} alt={`${upiApp} UPI QR code`} className="w-52 h-52 mx-auto" />
                ) : (
                  <div className="w-52 h-52 flex items-center justify-center">
                    <div className="w-8 h-8 border-2 border-purple-600 border-t-transparent rounded-full animate-spin" />
                  </div>
                )}
                <div className="mt-2 flex items-center justify-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
                  <span className="text-[10px] text-slate-900 font-bold uppercase tracking-wider">
                    Scan with {upiApp}, GPay, Paytm or any UPI app
                  </span>
                </div>
              </div>

              <div className="text-left bg-slate-850 p-3.5 rounded-xl border border-slate-700/80 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-300">Or pay by UPI ID (VPA)</span>
                  <button type="button" onClick={copyUpiId} className="text-[10px] text-purple-300 flex items-center gap-1 hover:underline">
                    {copiedUpi ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    {copiedUpi ? 'Copied' : 'Copy merchant UPI'}
                  </button>
                </div>
                <form onSubmit={handleVpaPay} className="flex gap-2">
                  <input
                    type="text"
                    value={vpaId}
                    onChange={(e) => setVpaId(e.target.value)}
                    placeholder="yourname@okhdfcbank or 9849000000@ybl"
                    className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono text-xs focus:outline-none focus:border-purple-500"
                  />
                  <button type="submit" disabled={isVerifyingUpi} className="px-4 py-2 rounded-xl bg-[#5f259f] hover:bg-[#4d1d82] text-white font-bold text-xs transition-colors">
                    Pay
                  </button>
                </form>
              </div>

              <button
                type="button"
                onClick={handleUpiPaid}
                disabled={isVerifyingUpi}
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-black text-sm shadow-xl transition-all flex items-center justify-center gap-2"
              >
                {isVerifyingUpi ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Checking payment status with {upiApp}…</span>
                  </>
                ) : (
                  <>
                    <Smartphone className="w-4 h-4" />
                    <span>I have paid ₹{totalAmount.toFixed(2)} — verify payment</span>
                  </>
                )}
              </button>

              <button type="button" onClick={() => setCheckoutStep('payment_select')} className="text-xs text-slate-400 hover:text-white">
                Choose another payment method
              </button>
            </div>
          )}

          {/* STEP 3B: CARD */}
          {checkoutStep === 'card_form' && (
            <div className="space-y-4 text-xs">
              <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                <span className="font-bold text-xs uppercase tracking-wider text-slate-400">Card payment details</span>
                <span className="text-emerald-400 font-bold">Total: ₹{totalAmount.toFixed(2)}</span>
              </div>

              <div className="p-5 rounded-2xl bg-gradient-to-tr from-slate-950 via-slate-800 to-emerald-950 border border-emerald-500/40 text-white shadow-xl space-y-4 relative overflow-hidden">
                <div className="absolute -right-16 -top-16 w-48 h-48 rounded-full bg-emerald-500/10 blur-2xl" />
                <div className="flex justify-between items-start relative">
                  <div>
                    <span className="text-[10px] uppercase font-bold tracking-widest text-emerald-400">TSREDCO EV PayCard</span>
                    <h5 className="font-mono text-base tracking-widest mt-1">{cardNumber || '•••• •••• •••• ••••'}</h5>
                  </div>
                  <div className="text-right font-black text-sm text-emerald-300">{detectBrand(cardDigits)}</div>
                </div>
                <div className="flex justify-between items-end pt-2 text-[10px] text-slate-400 relative">
                  <div>
                    <span className="block uppercase">Cardholder</span>
                    <span className="text-white font-bold text-xs">{(cardHolder || 'CARD HOLDER').toUpperCase()}</span>
                  </div>
                  <div>
                    <span className="block uppercase">Expires</span>
                    <span className="text-white font-mono font-bold text-xs">{cardExpiry || 'MM/YY'}</span>
                  </div>
                </div>
              </div>

              {cardError && (
                <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{cardError}</span>
                </div>
              )}

              <form onSubmit={handleCardSubmit} className="space-y-3">
                <div>
                  <label className="block text-slate-300 font-bold mb-1">Card number</label>
                  <div className="relative">
                    <CreditCard className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
                    <input
                      type="text"
                      inputMode="numeric"
                      autoComplete="cc-number"
                      required
                      value={cardNumber}
                      onChange={(e) => {
                        const formatted = formatCardNumber(e.target.value);
                        setCardNumber(formatted);
                        const detected = detectBankFromBin(formatted.replace(/\s/g, ''));
                        if (detected) setSelectedBank(detected);
                      }}
                      placeholder="1234 5678 9012 3456"
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl pl-9 pr-3 py-2.5 text-white font-mono text-sm tracking-wider focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-300 font-bold mb-1">Cardholder name</label>
                  <input
                    type="text"
                    required
                    autoComplete="cc-name"
                    value={cardHolder}
                    onChange={(e) => setCardHolder(e.target.value)}
                    placeholder="Name exactly as printed on card"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-300 font-bold mb-1">Expiry (MM/YY)</label>
                    <input
                      type="text"
                      inputMode="numeric"
                      autoComplete="cc-exp"
                      required
                      value={cardExpiry}
                      onChange={(e) => setCardExpiry(formatExpiry(e.target.value))}
                      placeholder="MM/YY"
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2.5 text-white font-mono text-center focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 font-bold mb-1">CVV</label>
                    <input
                      type="password"
                      inputMode="numeric"
                      autoComplete="cc-csc"
                      required
                      maxLength="4"
                      value={cardCvv}
                      onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
                      placeholder="•••"
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2.5 text-white font-mono text-center focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-300 font-bold mb-1">Issuing bank</label>
                  <select
                    value={selectedBank}
                    onChange={(e) => setSelectedBank(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2.5 text-white font-medium focus:outline-none focus:border-emerald-500"
                  >
                    {BANKS.map((bank) => (
                      <option key={bank.id} value={bank.id}>
                        {bank.id}
                      </option>
                    ))}
                  </select>
                </div>

                <button type="submit" className="w-full py-3.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-slate-950 font-black text-sm shadow-xl transition-all flex items-center justify-center gap-2 mt-2">
                  <Lock className="w-4 h-4" />
                  <span>Continue to bank verification (₹{totalAmount.toFixed(2)})</span>
                </button>
              </form>

              <div className="text-center">
                <button type="button" onClick={() => setCheckoutStep('payment_select')} className="text-xs text-slate-400 hover:text-white">
                  Change payment method
                </button>
              </div>
            </div>
          )}

          {/* STEP 3C: NET BANKING */}
          {checkoutStep === 'netbanking' && (
            <div className="space-y-4 text-xs">
              <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                <span className="font-bold text-xs uppercase tracking-wider text-slate-400">Net banking</span>
                <span className="text-teal-400 font-bold">Total: ₹{totalAmount.toFixed(2)}</span>
              </div>

              <p className="text-[11px] text-slate-400">Choose your bank, then sign in with your net banking customer ID.</p>

              <div className="grid grid-cols-2 gap-2">
                {BANKS.map((bank) => (
                  <button
                    key={bank.id}
                    type="button"
                    onClick={() => setNetBank(bank.id)}
                    className={`p-3 rounded-xl border text-left transition-all flex items-center gap-2.5 ${
                      netBank === bank.id
                        ? 'border-teal-500 bg-teal-500/10 text-white'
                        : 'border-slate-700 bg-slate-850 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    <span className="w-8 h-8 rounded-lg flex items-center justify-center text-[10px] font-black text-white" style={{ backgroundColor: bank.color }}>
                      {bank.short.slice(0, 2)}
                    </span>
                    <span className="font-semibold text-[11px] leading-tight">{bank.id}</span>
                  </button>
                ))}
              </div>

              <form onSubmit={handleNetBankingSubmit} className="p-4 rounded-2xl bg-slate-850 border border-slate-700 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Bank</span>
                  <span className="font-bold text-white">{netBank}</span>
                </div>
                <div>
                  <label className="block text-slate-300 font-bold mb-1">Net banking customer ID</label>
                  <input
                    type="text"
                    required
                    value={netCustomerId}
                    onChange={(e) => setNetCustomerId(e.target.value)}
                    placeholder="e.g. SBI12345678"
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2.5 text-white font-mono focus:outline-none focus:border-teal-500"
                  />
                </div>
                <button type="submit" className="w-full py-3 rounded-xl bg-teal-500 hover:bg-teal-600 text-slate-950 font-black text-sm shadow-md transition-colors flex items-center justify-center gap-2">
                  <Lock className="w-4 h-4" />
                  <span>Sign in & pay ₹{totalAmount.toFixed(2)}</span>
                </button>
              </form>

              <button type="button" onClick={() => setCheckoutStep('payment_select')} className="w-full text-center text-xs text-slate-400 hover:text-white">
                Change payment method
              </button>
            </div>
          )}

          {/* STEP 3D: BANK OTP */}
          {checkoutStep === 'bank_otp' && (
            <div className="space-y-4 text-center text-xs">
              <div className="w-12 h-12 rounded-full bg-teal-500/20 text-teal-400 flex items-center justify-center mx-auto">
                <ShieldCheck className="w-6 h-6" />
              </div>

              <div>
                <h4 className="text-base font-black text-white">
                  {otpPurpose === 'netbanking' ? netBank : selectedBank} 3D-Secure
                </h4>
                <p className="text-xs text-slate-400 mt-1">
                  {otpPurpose === 'netbanking'
                    ? 'A verification code was sent to the mobile number registered with your net banking account.'
                    : `A verification code was sent to the mobile number linked to your card ending ${cardDigits.slice(-4) || '••••'}.`}
                </p>
              </div>

              <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700 text-left flex items-start gap-2.5">
                <Smartphone className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400">Bank SMS (sandbox delivery)</span>
                  <p className="text-[11px] text-slate-200 mt-0.5">
                    {generatedOtp} is your OTP for ₹{totalAmount.toFixed(2)} at TSREDCO EV Portal. Do not share it with anyone.
                  </p>
                </div>
              </div>

              <form onSubmit={handleVerifyOtp} className="p-5 rounded-2xl bg-slate-850 border border-slate-700 space-y-3 text-left">
                <div className="flex justify-between items-center text-slate-300">
                  <span>Merchant</span>
                  <span className="font-bold text-white">TSREDCO EV Portal</span>
                </div>
                <div className="flex justify-between items-center text-slate-300">
                  <span>Transaction amount</span>
                  <span className="font-black text-emerald-400 text-sm">₹{totalAmount.toFixed(2)}</span>
                </div>

                <div className="pt-2">
                  <label className="block text-slate-300 font-bold mb-1">Enter 6-digit OTP</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    maxLength="6"
                    value={bankOtp}
                    onChange={(e) => setBankOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="••••••"
                    className="w-full bg-slate-900 border border-emerald-500 rounded-xl px-3 py-2.5 text-center text-xl font-mono font-black tracking-widest text-emerald-400 focus:outline-none"
                  />
                  {otpError && <p className="text-[11px] text-rose-400 mt-1">{otpError}</p>}
                  <button
                    type="button"
                    onClick={() => {
                      setGeneratedOtp(generateOtp());
                      setOtpError('');
                    }}
                    className="mt-2 text-[11px] text-teal-400 hover:underline flex items-center gap-1"
                  >
                    <RefreshCw className="w-3 h-3" /> Resend OTP
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={isVerifyingOtp}
                  className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-black text-sm shadow-md transition-all flex items-center justify-center gap-2 mt-2"
                >
                  {isVerifyingOtp ? (
                    <div className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <span>Authorise & pay ₹{totalAmount.toFixed(2)}</span>
                      <Check className="w-4 h-4 stroke-[3]" />
                    </>
                  )}
                </button>
              </form>

              <button
                type="button"
                onClick={() => setCheckoutStep(otpPurpose === 'netbanking' ? 'netbanking' : 'card_form')}
                className="text-xs text-slate-400 hover:text-white"
              >
                Back
              </button>
            </div>
          )}

          {/* STEP 4: SUCCESS + PASS */}
          {checkoutStep === 'success' && bookingPass && (
            <div className="space-y-4 text-center">
              <div className="w-16 h-16 rounded-full bg-emerald-500/20 border-2 border-emerald-500 text-emerald-400 flex items-center justify-center mx-auto animate-bounce">
                <CheckCircle className="w-10 h-10" />
              </div>

              <div>
                <h4 className="text-xl font-extrabold text-white">Payment confirmed & slot reserved!</h4>
                <p className="text-xs text-slate-400 mt-1">
                  Booking ID <strong className="text-emerald-400 font-mono">{bookingPass.id}</strong>
                </p>
              </div>

              {txnReceipt && (
                <div className="p-4 rounded-2xl bg-slate-850 border border-slate-700 text-left space-y-2 text-xs">
                  <div className="flex items-center gap-2 text-emerald-400 font-bold">
                    <Receipt className="w-4 h-4" />
                    <span>Payment receipt</span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Transaction reference</span>
                    <span className="font-mono text-white">{txnReceipt.reference}</span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Paid via</span>
                    <span className="text-white font-semibold">{txnReceipt.method}</span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Amount</span>
                    <span className="font-black text-emerald-400">₹{Number(txnReceipt.amount).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Status</span>
                    <span className="text-emerald-400 font-bold uppercase">Success</span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Time</span>
                    <span className="text-slate-300">{new Date(txnReceipt.at).toLocaleString()}</span>
                  </div>
                </div>
              )}

              <div className="p-5 rounded-2xl bg-gradient-to-b from-slate-800 to-slate-850 border-2 border-emerald-500/40 text-left relative overflow-hidden shadow-2xl space-y-4">
                <div className="flex items-start justify-between pb-3 border-b border-slate-700">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-400">Telangana State EV Booking Pass</span>
                    <h5 className="font-black text-sm text-white mt-0.5">{bookingPass.station_name}</h5>
                    <p className="text-[11px] text-slate-400">{bookingPass.exact_street_address}</p>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-mono font-bold text-emerald-400">{bookingPass.id}</span>
                    <span className="block text-[10px] text-slate-500">{bookingPass.booking_date}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs border-b border-slate-700 pb-3">
                  <div>
                    <span className="text-slate-400">Reserved slot</span>
                    <p className="font-bold text-white">{bookingPass.start_time} - {bookingPass.end_time}</p>
                  </div>
                  <div>
                    <span className="text-slate-400">Bay & connector</span>
                    <p className="font-bold text-emerald-400">{bookingPass.port_id} • {bookingPass.connector_type}</p>
                  </div>
                  <div>
                    <span className="text-slate-400">Reserved energy</span>
                    <p className="font-bold text-white">{bookingPass.estimated_kwh} kWh (~₹{bookingPass.applicable_tariff}/kWh)</p>
                  </div>
                  <div>
                    <span className="text-slate-400">Amount paid</span>
                    <p className="font-black text-emerald-400 text-sm">₹{Number(bookingPass.total_amount).toFixed(2)}</p>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-slate-900/80 p-3.5 rounded-xl border border-slate-700">
                  <div className="flex items-center gap-3">
                    {bookingPass.qr_image_url && (
                      <img src={bookingPass.qr_image_url} alt="Booking QR pass" className="w-20 h-20 rounded-lg border border-white/20 bg-white p-1" />
                    )}
                    <div>
                      <span className="text-[10px] text-slate-400 uppercase font-semibold">Start session PIN</span>
                      <div className="text-3xl font-black tracking-widest text-emerald-400 font-mono">{bookingPass.otp_pin}</div>
                      <p className="text-[10px] text-slate-400">Scan QR or enter the PIN at the charger screen</p>
                    </div>
                  </div>
                  <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-xs font-semibold">
                    <ShieldCheck className="w-4 h-4" />
                    <span>Verified session</span>
                  </div>
                </div>
              </div>

              <button onClick={onClose} className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-black text-xs transition-colors shadow-lg">
                Close & view in My Bookings
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Payment processing overlay */}
      {isProcessing && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/80 backdrop-blur-sm">
          <div className="p-8 rounded-3xl bg-slate-900 border border-slate-700 text-center space-y-4 max-w-xs w-full mx-4 shadow-2xl">
            <div className="w-14 h-14 rounded-full border-4 border-emerald-500 border-t-transparent animate-spin mx-auto" />
            <div>
              <h4 className="font-black text-white text-sm">Processing payment</h4>
              <p className="text-[11px] text-slate-400 mt-1">{processingLabel}</p>
            </div>
            <div className="flex items-center justify-center gap-1.5 text-[10px] text-emerald-400 font-semibold">
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>Secured by TSREDCO Payment Gateway</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
