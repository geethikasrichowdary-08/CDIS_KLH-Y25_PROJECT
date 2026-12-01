const express = require('express');
const QRCode = require('qrcode');
const { query, get, run } = require('../db');
const { authenticate } = require('../middleware/auth');
const { logAudit } = require('../utils/auditLogger');
const routerplus = require('../utils/routerplus');

const router = express.Router();

const emitUpdate = (req, event, data) => {
  const io = req.app.get('io');
  if (io) io.emit(event, data);
};

// Smart Slot Suggestions. The recommendations come from the RouterPlus gateway;
// the rule ranking below is kept as the fallback when no key is configured and
// as the shortlist the gateway ranks.
router.get('/suggestions', async (req, res) => {
  try {
    const { station_id, vehicle_id, connector_type, target_kwh } = req.query;

    const stations = await query(`
      SELECT s.*, 
             (SELECT COUNT(*) FROM charging_ports cp WHERE cp.station_id = s.station_id AND cp.status = 'Available') as available_ports,
             COALESCE((SELECT AVG(rating) FROM reviews r WHERE r.station_id = s.station_id AND r.is_hidden = 0), 4.5) as avg_rating
      FROM stations s
      WHERE s.status = 'Operational'
    `);

    if (stations.length === 0) return res.json({ suggestions: [] });

    // Find cheapest station
    const cheapest = [...stations].sort((a, b) => a.tariff_inr_per_kwh - b.tariff_inr_per_kwh)[0];

    // Find fastest (stations having 60kW+ CCS-II DC available)
    const fastest = [...stations].filter(s => s.connector_types.includes('CCS-II DC'))
      .sort((a, b) => b.available_ports - a.available_ports)[0] || stations[0];

    // Find highest rated
    const highestRated = [...stations].sort((a, b) => b.avg_rating - a.avg_rating)[0];

    // Least crowded
    const leastCrowded = [...stations].sort((a, b) => b.available_ports - a.available_ports)[0];

    // Off-peak suggestion
    const offPeakBest = [...stations].sort((a, b) => a.off_peak_rate - b.off_peak_rate)[0];

    const ruleSuggestions = [
      {
        tag: 'Cheapest Option',
        title: 'Budget Saver Slot',
        station: cheapest,
        slot_time: '23:00 - 00:00 (Super Off-Peak)',
        rate: `₹${cheapest.off_peak_rate}/kWh`,
        benefit: 'Lowest tariff with night discount'
      },
      {
        tag: 'Fastest Charging',
        title: 'HyperCharge 60kW DC',
        station: fastest,
        slot_time: 'Immediate Available Slot',
        rate: `₹${fastest.ccs2_rate}/kWh`,
        benefit: '10% to 80% SoC in ~35-45 minutes'
      },
      {
        tag: 'Top Rated Hub',
        title: 'Verified Experience',
        station: highestRated,
        slot_time: '16:00 - 17:00',
        rate: `₹${highestRated.tariff_inr_per_kwh}/kWh`,
        benefit: `Rated ★${highestRated.avg_rating} by EV drivers`
      },
      {
        tag: 'Least Crowded',
        title: 'Zero Waiting Queue',
        station: leastCrowded,
        slot_time: 'Next Available Slot',
        rate: `₹${leastCrowded.tariff_inr_per_kwh}/kWh`,
        benefit: `${leastCrowded.available_ports} ports currently open`
      }
    ];

    // The gateway only sees a shortlist, so it can never recommend a station
    // that the database does not list.
    const shortlist = [];
    [cheapest, fastest, highestRated, leastCrowded, offPeakBest, ...stations].forEach((station) => {
      if (shortlist.length >= 8) return;
      if (!shortlist.some((s) => s.station_id === station.station_id)) shortlist.push(station);
    });

    let suggestions = ruleSuggestions;
    let source = 'rules';

    if (routerplus.isEnabled()) {
      const aiPicks = await routerplus.requestSlotRecommendations(shortlist, req.query);
      if (aiPicks) {
        const byId = new Map(shortlist.map((station) => [station.station_id, station]));
        const mapped = aiPicks
          .map((pick) => {
            const station = byId.get(pick.station_id);
            if (!station) return null;
            return {
              tag: pick.tag,
              title: pick.title,
              station,
              slot_time: pick.slot_time,
              rate: `₹${station.tariff_inr_per_kwh}/kWh`,
              benefit: pick.benefit
            };
          })
          .filter(Boolean);

        if (mapped.length > 0) {
          suggestions = mapped;
          source = 'routerplus';
        }
      }
    }

    res.json({ suggestions, source });
  } catch (err) {
    res.status(500).json({ error: 'Failed to calculate suggestions.' });
  }
});

// List Bookings (Customer sees own, Admin sees all)
router.get('/', authenticate, async (req, res) => {
  try {
    let sql = `
      SELECT b.*, 
             s.station_name, s.exact_street_address, s.area, s.district_or_city, s.operator,
             cp.port_number,
             v.vehicle_name, v.vehicle_type, v.registration_no,
             u.name as customer_name, u.email as customer_email, u.mobile as customer_mobile
      FROM bookings b
      JOIN stations s ON b.station_id = s.station_id
      JOIN charging_ports cp ON b.port_id = cp.id
      LEFT JOIN vehicles v ON b.vehicle_id = v.id
      JOIN users u ON b.user_id = u.id
    `;
    const params = [];

    if (req.user.role === 'customer') {
      sql += ' WHERE b.user_id = ?';
      params.push(req.user.id);
    } else if (req.user.role === 'service_person') {
      const user = await get('SELECT assigned_station_id FROM users WHERE id = ?', [req.user.id]);
      sql += ' WHERE b.station_id = ?';
      params.push(user.assigned_station_id || '');
    }

    sql += ' ORDER BY b.created_at DESC';

    const bookings = await query(sql, params);
    res.json({ bookings });
  } catch (err) {
    console.error('Fetch bookings error:', err);
    res.status(500).json({ error: 'Failed to fetch bookings.' });
  }
});

// Single Booking
router.get('/:id', authenticate, async (req, res) => {
  try {
    const booking = await get(`
      SELECT b.*, 
             s.station_name, s.exact_street_address, s.area, s.district_or_city, s.operator, s.pincode,
             cp.port_number, cp.max_power_kw,
             v.vehicle_name, v.vehicle_type, v.registration_no,
             u.name as customer_name, u.email as customer_email, u.mobile as customer_mobile
      FROM bookings b
      JOIN stations s ON b.station_id = s.station_id
      JOIN charging_ports cp ON b.port_id = cp.id
      LEFT JOIN vehicles v ON b.vehicle_id = v.id
      JOIN users u ON b.user_id = u.id
      WHERE b.id = ?
    `, [req.params.id]);

    if (!booking) return res.status(404).json({ error: 'Booking not found.' });

    // Generate Base64 QR code image on the fly
    const qrDataUrl = await QRCode.toDataURL(booking.qr_code_data, {
      width: 250,
      margin: 2,
      color: { dark: '#064e3b', light: '#ffffff' }
    });
    booking.qr_image_url = qrDataUrl;

    res.json({ booking });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch booking details.' });
  }
});

// Create Booking & Checkout
router.post('/', authenticate, async (req, res) => {
  try {
    const {
      station_id,
      port_id,
      vehicle_id,
      booking_date,
      start_time,
      end_time,
      connector_type,
      estimated_kwh,
      payment_method,
      coupon_code
    } = req.body;

    if (!station_id || !booking_date || !start_time || !end_time || !estimated_kwh) {
      return res.status(400).json({ error: 'Please provide all booking schedule details.' });
    }

    const station = await get('SELECT * FROM stations WHERE station_id = ?', [station_id]);
    if (!station) return res.status(404).json({ error: 'Selected charging station not found.' });

    // Find available port for connector if not explicitly passed
    let selectedPort = null;
    if (port_id) {
      selectedPort = await get('SELECT * FROM charging_ports WHERE id = ? AND station_id = ?', [port_id, station_id]);
    } else {
      selectedPort = await get(`
        SELECT * FROM charging_ports 
        WHERE station_id = ? AND connector_type = ? AND status = 'Available'
        LIMIT 1
      `, [station_id, connector_type || 'CCS-II DC']);
    }

    if (!selectedPort) {
      // Suggest joining waitlist
      return res.status(409).json({
        error: 'No available charging ports found for this connector at selected station.',
        can_waitlist: true,
        station_id
      });
    }

    // Tariff calculation:
    // Check if slot falls in off-peak time (23:00 to 06:00)
    const hour = parseInt(start_time.split(':')[0], 10);
    const isOffPeak = hour >= 23 || hour < 6;
    const isPeak = hour >= 18 && hour < 22;

    let baseRate = station.tariff_inr_per_kwh;
    if (connector_type === 'CCS-II DC' && station.ccs2_rate) baseRate = station.ccs2_rate;
    else if (connector_type === 'Type-2 AC' && station.type2_rate) baseRate = station.type2_rate;
    else if (connector_type === 'LECCS' && station.leccs_rate) baseRate = station.leccs_rate;
    else if (connector_type === 'Bharat DC-001' && station.bharat_rate) baseRate = station.bharat_rate;

    let applicableTariff = baseRate;
    if (isOffPeak) applicableTariff = station.off_peak_rate || (baseRate * 0.75);
    else if (isPeak) applicableTariff = station.peak_rate || (baseRate * 1.2);

    let kwh = parseFloat(estimated_kwh);
    let subtotal = kwh * applicableTariff;

    // Apply coupon if valid
    let discount = 0;
    if (coupon_code) {
      const coupon = await get('SELECT * FROM offers_coupons WHERE code = ? AND is_active = 1', [coupon_code.toUpperCase().trim()]);
      if (coupon && subtotal >= coupon.min_amount) {
        discount = Math.min((subtotal * coupon.discount_percent) / 100, coupon.max_discount);
      }
    }

    const totalAmount = Math.max(0, subtotal - discount);

    const bookingId = 'TG-BK-' + Math.floor(10000 + Math.random() * 90000);
    const otpPin = Math.floor(1000 + Math.random() * 9000).toString();
    const qrData = `TG-EV-SESSION:${bookingId}:${station_id}:${selectedPort.id}:OTP${otpPin}`;

    await run(`
      INSERT INTO bookings (
        id, user_id, station_id, port_id, vehicle_id, booking_date, start_time, end_time,
        connector_type, estimated_kwh, tariff_per_kwh, total_amount, payment_method,
        payment_status, booking_status, qr_code_data, otp_pin
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Paid', 'Upcoming', ?, ?)
    `, [
      bookingId, req.user.id, station_id, selectedPort.id, vehicle_id || null,
      booking_date, start_time, end_time, connector_type || selectedPort.connector_type,
      kwh, applicableTariff, totalAmount, payment_method || 'UPI', qrData, otpPin
    ]);

    // Mark port as Reserved
    await run(`UPDATE charging_ports SET status = 'Reserved', current_booking_id = ? WHERE id = ?`, [bookingId, selectedPort.id]);

    // Create In-App Notification
    const notifId = 'NOTIF-' + Date.now().toString(36);
    await run(`
      INSERT INTO notifications (id, user_id, role_target, title, message, type, action_url)
      VALUES (?, ?, 'customer', ?, ?, 'booking', '/bookings')
    `, [
      notifId, req.user.id,
      `Slot Booked: ${bookingId}`,
      `Your charging slot at ${station.station_name} for ${booking_date} at ${start_time} is confirmed. OTP: ${otpPin}`
    ]);

    await logAudit({
      req,
      action: 'BOOKING_CREATE',
      affectedType: 'booking',
      affectedId: bookingId,
      newValue: { station_id, port_id: selectedPort.id, totalAmount, otpPin }
    });

    emitUpdate(req, 'booking_created', { booking_id: bookingId, station_id });
    emitUpdate(req, 'port_status_changed', { station_id, port_id: selectedPort.id, status: 'Reserved' });

    // Generate Base64 QR
    const qrDataUrl = await QRCode.toDataURL(qrData, { width: 250, margin: 2, color: { dark: '#064e3b', light: '#ffffff' } });

    res.status(201).json({
      message: 'Booking confirmed and payment simulated successfully!',
      booking: {
        id: bookingId,
        station_name: station.station_name,
        exact_street_address: station.exact_street_address,
        port_id: selectedPort.id,
        booking_date,
        start_time,
        end_time,
        connector_type: connector_type || selectedPort.connector_type,
        estimated_kwh: kwh,
        total_amount: totalAmount,
        applicable_tariff: applicableTariff,
        is_off_peak: isOffPeak,
        is_peak: isPeak,
        discount,
        otp_pin: otpPin,
        qr_code_data: qrData,
        qr_image_url: qrDataUrl,
        payment_status: 'Paid',
        booking_status: 'Upcoming'
      }
    });
  } catch (err) {
    console.error('Create booking error:', err);
    res.status(500).json({ error: 'Failed to create booking.' });
  }
});

// Cancel Booking & Trigger Waitlist
router.post('/:id/cancel', authenticate, async (req, res) => {
  try {
    const booking = await get('SELECT * FROM bookings WHERE id = ?', [req.params.id]);
    if (!booking) return res.status(404).json({ error: 'Booking not found.' });

    if (req.user.role === 'customer' && booking.user_id !== req.user.id) {
      return res.status(403).json({ error: 'You cannot cancel another customer booking.' });
    }

    if (booking.booking_status === 'Cancelled') {
      return res.status(400).json({ error: 'Booking is already cancelled.' });
    }

    await run(`
      UPDATE bookings SET
        booking_status = 'Cancelled',
        refund_status = 'Refund Processed (₹' || total_amount || ')',
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `, [req.params.id]);

    // Free up port
    await run(`
      UPDATE charging_ports SET status = 'Available', current_booking_id = NULL
      WHERE id = ? AND current_booking_id = ?
    `, [booking.port_id, booking.id]);

    // Waitlist check: Check if someone is waiting for this station
    const waitingUser = await get(`
      SELECT * FROM waitlists 
      WHERE station_id = ? AND status = 'Waiting'
      ORDER BY created_at ASC
      LIMIT 1
    `, [booking.station_id]);

    if (waitingUser) {
      const offerExpiry = new Date(Date.now() + 15 * 60 * 1000).toISOString();
      await run(`
        UPDATE waitlists SET status = 'Offered', offer_expires_at = ? WHERE id = ?
      `, [offerExpiry, waitingUser.id]);

      // Notify the waitlist user
      const station = await get('SELECT station_name FROM stations WHERE station_id = ?', [booking.station_id]);
      const notifId = 'NOTIF-WL-' + Date.now().toString(36);
      await run(`
        INSERT INTO notifications (id, user_id, role_target, title, message, type, action_url)
        VALUES (?, ?, 'customer', 'Slot Available on Waitlist!', ?, 'waitlist', '/stations')
      `, [
        notifId, waitingUser.user_id,
        `A slot at ${station ? station.station_name : 'your waitlisted station'} just opened! You have 15 minutes to confirm booking.`
      ]);

      emitUpdate(req, 'waitlist_offered', {
        waitlist_id: waitingUser.id,
        user_id: waitingUser.user_id,
        station_id: booking.station_id
      });
    }

    await logAudit({
      req,
      action: 'BOOKING_CANCEL',
      affectedType: 'booking',
      affectedId: booking.id,
      oldValue: booking.booking_status,
      newValue: 'Cancelled'
    });

    emitUpdate(req, 'booking_cancelled', { booking_id: booking.id, station_id: booking.station_id });
    emitUpdate(req, 'port_status_changed', { station_id: booking.station_id, port_id: booking.port_id, status: 'Available' });

    res.json({
      message: 'Booking cancelled successfully. Mock refund of ₹' + booking.total_amount + ' initiated to source account.',
      refund_status: 'Refund Processed'
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to cancel booking.' });
  }
});

// Reschedule Booking
router.post('/:id/reschedule', authenticate, async (req, res) => {
  try {
    const { new_date, new_start_time, new_end_time } = req.body;
    const booking = await get('SELECT * FROM bookings WHERE id = ?', [req.params.id]);
    if (!booking) return res.status(404).json({ error: 'Booking not found.' });

    if (req.user.role === 'customer' && booking.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Unauthorized.' });
    }

    if (!new_date || !new_start_time || !new_end_time) {
      return res.status(400).json({ error: 'Please provide new date and time.' });
    }

    const oldDetails = { date: booking.booking_date, time: booking.start_time };

    await run(`
      UPDATE bookings SET
        booking_date = ?,
        start_time = ?,
        end_time = ?,
        booking_status = 'Rescheduled',
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `, [new_date, new_start_time, new_end_time, req.params.id]);

    await logAudit({
      req,
      action: 'BOOKING_RESCHEDULE',
      affectedType: 'booking',
      affectedId: booking.id,
      oldValue: oldDetails,
      newValue: { date: new_date, time: new_start_time }
    });

    emitUpdate(req, 'booking_rescheduled', { booking_id: booking.id });

    res.json({ message: 'Booking rescheduled successfully to ' + new_date + ' at ' + new_start_time });
  } catch (err) {
    res.status(500).json({ error: 'Failed to reschedule booking.' });
  }
});

// Start Charging Session (Simulate QR Scan / OTP Entry)
router.post('/:id/session/start', authenticate, async (req, res) => {
  try {
    const { otp_pin } = req.body;
    const booking = await get('SELECT * FROM bookings WHERE id = ?', [req.params.id]);
    if (!booking) return res.status(404).json({ error: 'Booking not found.' });

    if (otp_pin && otp_pin !== booking.otp_pin) {
      return res.status(400).json({ error: 'Invalid OTP PIN entered. Please check your Booking Pass.' });
    }

    await run(`UPDATE bookings SET booking_status = 'Active', updated_at = CURRENT_TIMESTAMP WHERE id = ?`, [booking.id]);
    await run(`UPDATE charging_ports SET status = 'Charging' WHERE id = ?`, [booking.port_id]);

    emitUpdate(req, 'port_status_changed', { station_id: booking.station_id, port_id: booking.port_id, status: 'Charging' });
    emitUpdate(req, 'booking_status_changed', { booking_id: booking.id, status: 'Active' });

    res.json({ message: 'Charging session started! Current flow: 60kW DC Fast Charge active.', status: 'Active' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to start charging session.' });
  }
});

// Stop Charging Session & Apply Idle Overstay Fee if overdue
router.post('/:id/session/stop', authenticate, async (req, res) => {
  try {
    const booking = await get('SELECT b.*, s.idle_fee_per_min FROM bookings b JOIN stations s ON b.station_id = s.station_id WHERE b.id = ?', [req.params.id]);
    if (!booking) return res.status(404).json({ error: 'Booking not found.' });

    // Mock idle fee calculation: if overstay minutes passed in body or 0
    const overstayMins = req.body.overstay_minutes ? parseInt(req.body.overstay_minutes) : 0;
    let idleFee = 0;
    if (overstayMins > 15) {
      // 15 min grace period
      idleFee = (overstayMins - 15) * (booking.idle_fee_per_min || 5.0);
    }

    await run(`
      UPDATE bookings SET
        booking_status = 'Completed',
        idle_fee = ?,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `, [idleFee, booking.id]);

    await run(`UPDATE charging_ports SET status = 'Available', current_booking_id = NULL WHERE id = ?`, [booking.port_id]);

    emitUpdate(req, 'port_status_changed', { station_id: booking.station_id, port_id: booking.port_id, status: 'Available' });
    emitUpdate(req, 'booking_status_changed', { booking_id: booking.id, status: 'Completed' });

    res.json({
      message: 'Charging session completed!',
      status: 'Completed',
      idle_fee: idleFee,
      notice: idleFee > 0 ? `₹${idleFee} overstay penalty applied for ${overstayMins} mins parking beyond booking end time.` : 'No idle penalty incurred.'
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to stop charging session.' });
  }
});

// Join Waitlist
router.post('/waitlist', authenticate, async (req, res) => {
  try {
    const { station_id, connector_type, preferred_time } = req.body;
    if (!station_id) return res.status(400).json({ error: 'Station ID is required.' });

    const wlId = 'WL-' + Date.now().toString(36) + Math.random().toString(36).substring(2, 4);

    await run(`
      INSERT INTO waitlists (id, station_id, user_id, connector_type, preferred_time, status)
      VALUES (?, ?, ?, ?, ?, 'Waiting')
    `, [wlId, station_id, req.user.id, connector_type || 'CCS-II DC', preferred_time || 'Next Slot']);

    res.status(201).json({
      message: 'You have joined the waitlist! We will alert you immediately when a charging slot opens up.',
      waitlist_id: wlId
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to join waitlist.' });
  }
});

module.exports = router;
