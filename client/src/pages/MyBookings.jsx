import React, { useState, useEffect } from 'react';
import { 
  Calendar, 
  Clock, 
  MapPin, 
  QrCode, 
  Play, 
  Square, 
  XCircle, 
  RefreshCw, 
  Star, 
  CheckCircle, 
  AlertCircle, 
  ShieldCheck,
  Zap,
  ArrowRight
} from 'lucide-react';
import QRCode from 'qrcode';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useSocket } from '../context/SocketContext';

export const MyBookings = ({ openAuthModal }) => {
  const { user, isAuthenticated } = useAuth();
  const { t } = useLanguage();
  const { liveEvent } = useSocket();

  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activePass, setActivePass] = useState(null);
  const [activeQrUrl, setActiveQrUrl] = useState('');
  const [rescheduleBooking, setRescheduleBooking] = useState(null);
  const [newDate, setNewDate] = useState('');
  const [newStartTime, setNewStartTime] = useState('');
  const [newEndTime, setNewEndTime] = useState('');
  
  // Review modal state
  const [reviewBooking, setReviewBooking] = useState(null);
  const [rating, setRating] = useState(5);
  const [cleanliness, setCleanliness] = useState(5);
  const [safety, setSafety] = useState(5);
  const [speed, setSpeed] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [reviewSuccess, setReviewSuccess] = useState(false);

  const [message, setMessage] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const fetchBookings = async () => {
    if (!isAuthenticated) return;
    try {
      setLoading(true);
      const res = await fetch('/api/bookings', {
        headers: { Authorization: `Bearer ${localStorage.getItem('tg_ev_token')}` }
      });
      if (res.ok) {
        const data = await res.json();
        setBookings(data.bookings || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, [isAuthenticated, liveEvent]);

  // Open QR Modal
  const handleViewPass = async (b) => {
    setActivePass(b);
    try {
      const url = await QRCode.toDataURL(b.qr_code_data, {
        width: 260,
        margin: 2,
        color: { dark: '#064e3b', light: '#ffffff' }
      });
      setActiveQrUrl(url);
    } catch (err) {
      console.error(err);
    }
  };

  // Start Session Simulation
  const handleStartSession = async (b) => {
    try {
      const res = await fetch(`/api/bookings/${b.id}/session/start`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('tg_ev_token')}`
        },
        body: JSON.stringify({ otp_pin: b.otp_pin })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setMessage(data.message);
      await fetchBookings();
      setTimeout(() => setMessage(''), 5000);
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  // Stop Session Simulation
  const handleStopSession = async (b) => {
    try {
      const res = await fetch(`/api/bookings/${b.id}/session/stop`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('tg_ev_token')}`
        },
        body: JSON.stringify({ overstay_minutes: 0 })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setMessage(`${data.message} ${data.notice}`);
      await fetchBookings();
      setTimeout(() => setMessage(''), 6000);
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  // Cancel Booking
  const handleCancelBooking = async (b) => {
    if (!window.confirm(`Are you sure you want to cancel booking ${b.id}? A mock refund will be initiated.`)) return;

    try {
      const res = await fetch(`/api/bookings/${b.id}/cancel`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${localStorage.getItem('tg_ev_token')}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setMessage(data.message);
      await fetchBookings();
      setTimeout(() => setMessage(''), 6000);
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  // Reschedule Booking
  const handleConfirmReschedule = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`/api/bookings/${rescheduleBooking.id}/reschedule`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('tg_ev_token')}`
        },
        body: JSON.stringify({
          new_date: newDate,
          new_start_time: newStartTime,
          new_end_time: newEndTime
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setMessage(data.message);
      setRescheduleBooking(null);
      await fetchBookings();
      setTimeout(() => setMessage(''), 6000);
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  // Submit Review
  const handleSubmitReview = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('tg_ev_token')}`
        },
        body: JSON.stringify({
          station_id: reviewBooking.station_id,
          booking_id: reviewBooking.id,
          rating,
          cleanliness,
          safety,
          charging_speed: speed,
          review_text: reviewText
        })
      });
      if (res.ok) {
        setReviewSuccess(true);
        setTimeout(() => {
          setReviewBooking(null);
          setReviewSuccess(false);
          setReviewText('');
        }, 1200);
      }
    } catch (err) {
      console.error(err);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="max-w-md mx-auto my-20 p-8 rounded-2xl bg-slate-850 border border-slate-800 text-center space-y-4 shadow-2xl">
        <div className="w-12 h-12 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto">
          <Calendar className="w-6 h-6" />
        </div>
        <h3 className="text-lg font-bold text-white">Sign In to View Your Bookings</h3>
        <p className="text-xs text-slate-400">
          Access your digital QR passes, active charging sessions, and manage reservations.
        </p>
        <button
          onClick={() => openAuthModal('customer')}
          className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-xs"
        >
          Sign In Now
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight flex items-center gap-2">
            <Calendar className="w-7 h-7 text-emerald-400" />
            <span>{t('my_bookings')}</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Real-time digital passes, 4-digit start OTPs, session controls, and cancellation/reschedule records.
          </p>
        </div>
      </div>

      {message && (
        <div className="p-3.5 rounded-xl bg-emerald-500/20 border border-emerald-500 text-emerald-300 text-xs flex items-center gap-2">
          <CheckCircle className="w-4 h-4" />
          <span>{message}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-500/20 border border-rose-500 text-rose-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Bookings List */}
      <div className="space-y-4">
        {bookings.length === 0 ? (
          <div className="p-12 text-center bg-slate-850 rounded-2xl border border-slate-800">
            <Calendar className="w-10 h-10 text-slate-600 mx-auto mb-3" />
            <h4 className="text-base font-bold text-white">No Bookings Found</h4>
            <p className="text-xs text-slate-400 mt-1">You haven't reserved any EV charging slots yet.</p>
          </div>
        ) : (
          bookings.map((b) => {
            const isUpcoming = b.booking_status === 'Upcoming';
            const isActive = b.booking_status === 'Active';
            const isCompleted = b.booking_status === 'Completed';
            const isCancelled = b.booking_status === 'Cancelled';
            const isRescheduled = b.booking_status === 'Rescheduled';

            return (
              <div
                key={b.id}
                className="p-5 rounded-2xl bg-slate-850 border border-slate-800 hover:border-slate-700 transition-all shadow-xl space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-3 border-b border-slate-800">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400">
                        {b.id}
                      </span>
                      <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase ${
                        isActive
                          ? 'bg-amber-500/20 text-amber-400 animate-pulse'
                          : isUpcoming
                          ? 'bg-emerald-500/20 text-emerald-400'
                          : isCompleted
                          ? 'bg-blue-500/20 text-blue-400'
                          : 'bg-rose-500/20 text-rose-400'
                      }`}>
                        ● {b.booking_status}
                      </span>
                      <span className="text-xs text-slate-500">• Paid via {b.payment_method}</span>
                    </div>

                    <h3 className="font-extrabold text-base text-white mt-1.5">{b.station_name}</h3>
                    <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span>{b.exact_street_address}, {b.area}</span>
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleViewPass(b)}
                      className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 text-xs font-bold transition-colors"
                    >
                      <QrCode className="w-4 h-4" />
                      <span>{t('booking_pass_btn')}</span>
                    </button>
                  </div>
                </div>

                {/* Details Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div>
                    <span className="text-[11px] text-slate-400">Date & Slot</span>
                    <p className="font-bold text-white mt-0.5">{b.booking_date}</p>
                    <p className="text-slate-400">{b.start_time} - {b.end_time}</p>
                  </div>

                  <div>
                    <span className="text-[11px] text-slate-400">Port & Gun</span>
                    <p className="font-bold text-white mt-0.5">{b.port_id}</p>
                    <p className="text-emerald-400">{b.connector_type}</p>
                  </div>

                  <div>
                    <span className="text-[11px] text-slate-400">Energy & Rate</span>
                    <p className="font-bold text-white mt-0.5">{b.estimated_kwh} kWh</p>
                    <p className="text-slate-400">₹{b.tariff_per_kwh}/kWh</p>
                  </div>

                  <div>
                    <span className="text-[11px] text-slate-400">Amount Paid</span>
                    <p className="font-black text-emerald-400 text-sm mt-0.5">₹{b.total_amount.toFixed(2)}</p>
                    {b.refund_status !== 'None' && (
                      <p className="text-[10px] text-teal-400">{b.refund_status}</p>
                    )}
                  </div>
                </div>

                {/* Interactive Session Controls */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-800 text-xs">
                  
                  {/* OTP Start badge */}
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-slate-400">Start OTP PIN:</span>
                    <span className="px-2 py-0.5 rounded bg-slate-800 text-emerald-400 font-mono font-black text-sm border border-slate-700">
                      {b.otp_pin}
                    </span>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap items-center gap-2">
                    {isUpcoming && (
                      <>
                        <button
                          onClick={() => handleStartSession(b)}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          <span>{t('start_session')}</span>
                        </button>

                        <button
                          onClick={() => {
                            setRescheduleBooking(b);
                            setNewDate(b.booking_date);
                            setNewStartTime(b.start_time);
                            setNewEndTime(b.end_time);
                          }}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-750 text-slate-300 font-semibold border border-slate-700"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          <span>{t('reschedule')}</span>
                        </button>

                        <button
                          onClick={() => handleCancelBooking(b)}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 font-semibold"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>{t('cancel_booking')}</span>
                        </button>
                      </>
                    )}

                    {isActive && (
                      <button
                        onClick={() => handleStopSession(b)}
                        className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-600 text-white font-bold animate-pulse"
                      >
                        <Square className="w-3.5 h-3.5 fill-current" />
                        <span>{t('stop_session')}</span>
                      </button>
                    )}

                    {isCompleted && (
                      <button
                        onClick={() => setReviewBooking(b)}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 font-bold"
                      >
                        <Star className="w-3.5 h-3.5 fill-amber-400" />
                        <span>{t('rate_review')}</span>
                      </button>
                    )}
                  </div>
                </div>

              </div>
            );
          })
        )}
      </div>

      {/* QR Pass Modal */}
      {activePass && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
          <div className="bg-slate-900 border border-emerald-500/40 w-full max-w-sm rounded-2xl shadow-2xl overflow-hidden p-6 text-center space-y-4">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">Telangana EV Pass</span>
                <h4 className="font-extrabold text-sm text-white">{activePass.station_name}</h4>
              </div>
              <button onClick={() => setActivePass(null)} className="text-slate-400 hover:text-white">
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 bg-white rounded-xl inline-block shadow-inner mx-auto">
              {activeQrUrl && <img src={activeQrUrl} alt="QR" className="w-44 h-44" />}
            </div>

            <div className="space-y-1">
              <span className="text-[11px] text-slate-400 uppercase">Station Physical Start PIN</span>
              <div className="text-3xl font-black font-mono tracking-widest text-emerald-400">
                {activePass.otp_pin}
              </div>
            </div>

            <div className="text-left text-xs text-slate-400 bg-slate-850 p-3 rounded-xl border border-slate-800 space-y-1">
              <div className="flex justify-between">
                <span>Slot:</span>
                <span className="text-white font-semibold">{activePass.booking_date} ({activePass.start_time} - {activePass.end_time})</span>
              </div>
              <div className="flex justify-between">
                <span>Port:</span>
                <span className="text-white font-semibold">{activePass.port_id} • {activePass.connector_type}</span>
              </div>
            </div>

            <button
              onClick={() => setActivePass(null)}
              className="w-full py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-bold text-xs"
            >
              Close Pass
            </button>
          </div>
        </div>
      )}

      {/* Reschedule Modal */}
      {rescheduleBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
          <div className="bg-slate-900 border border-slate-700 w-full max-w-md rounded-2xl shadow-2xl p-6 space-y-4">
            <h4 className="font-bold text-sm text-white">Reschedule Booking ({rescheduleBooking.id})</h4>
            <form onSubmit={handleConfirmReschedule} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">New Date</label>
                <input
                  type="date"
                  required
                  value={newDate}
                  onChange={(e) => setNewDate(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">Start Time</label>
                  <input
                    type="time"
                    required
                    value={newStartTime}
                    onChange={(e) => setNewStartTime(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">End Time</label>
                  <input
                    type="time"
                    required
                    value={newEndTime}
                    onChange={(e) => setNewEndTime(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white"
                  />
                </div>
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setRescheduleBooking(null)}
                  className="flex-1 py-2 rounded-xl bg-slate-800 text-slate-300 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 rounded-xl bg-emerald-500 text-slate-950 font-bold"
                >
                  Confirm Reschedule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Review Modal */}
      {reviewBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
          <div className="bg-slate-900 border border-slate-700 w-full max-w-md rounded-2xl shadow-2xl p-6 space-y-4">
            <h4 className="font-bold text-sm text-white">Rate Charging Experience</h4>
            <p className="text-xs text-slate-400">{reviewBooking.station_name}</p>

            {reviewSuccess ? (
              <div className="p-6 text-center text-emerald-400 space-y-2">
                <CheckCircle className="w-10 h-10 mx-auto" />
                <p className="font-bold text-sm">Review Submitted Successfully!</p>
              </div>
            ) : (
              <form onSubmit={handleSubmitReview} className="space-y-3 text-xs">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Overall Rating (1 - 5 Stars)</label>
                  <div className="flex items-center gap-2">
                    {[1, 2, 3, 4, 5].map(star => (
                      <button
                        type="button"
                        key={star}
                        onClick={() => setRating(star)}
                        className="p-1 text-amber-400 hover:scale-110 transition-transform"
                      >
                        <Star className={`w-6 h-6 ${star <= rating ? 'fill-amber-400' : 'text-slate-600'}`} />
                      </button>
                    ))}
                    <span className="font-bold text-amber-400 ml-2">{rating}.0 / 5.0</span>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[10px] text-slate-400">Cleanliness</label>
                    <select
                      value={cleanliness}
                      onChange={(e) => setCleanliness(e.target.value)}
                      className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1 text-white"
                    >
                      <option value="5">5 ★ (Spotless)</option>
                      <option value="4">4 ★ (Good)</option>
                      <option value="3">3 ★ (Average)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-400">Safety & Lighting</label>
                    <select
                      value={safety}
                      onChange={(e) => setSafety(e.target.value)}
                      className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1 text-white"
                    >
                      <option value="5">5 ★ (Very Safe)</option>
                      <option value="4">4 ★ (Safe)</option>
                      <option value="3">3 ★ (Moderate)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-400">Charging Speed</label>
                    <select
                      value={speed}
                      onChange={(e) => setSpeed(e.target.value)}
                      className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1 text-white"
                    >
                      <option value="5">5 ★ (Fastest)</option>
                      <option value="4">4 ★ (Standard)</option>
                      <option value="3">3 ★ (Slow)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Your Written Review</label>
                  <textarea
                    rows="3"
                    value={reviewText}
                    onChange={(e) => setReviewText(e.target.value)}
                    placeholder="Share feedback on waiting time, staff behaviour, or amenities..."
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-3 text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setReviewBooking(null)}
                    className="flex-1 py-2 rounded-xl bg-slate-800 text-slate-300 font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2 rounded-xl bg-emerald-500 text-slate-950 font-bold"
                  >
                    Post Review
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

    </div>
  );
};
