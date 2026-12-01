const express = require('express');
const { query, get, run } = require('../db');
const { authenticate, requireRole } = require('../middleware/auth');
const { logAudit } = require('../utils/auditLogger');

const router = express.Router();

const emitUpdate = (req, event, data) => {
  const io = req.app.get('io');
  if (io) io.emit(event, data);
};

// Get notifications
router.get('/', authenticate, async (req, res) => {
  try {
    const role = req.user.role;
    const notifs = await query(`
      SELECT * FROM notifications
      WHERE user_id = ? OR role_target = ? OR role_target = 'all'
      ORDER BY created_at DESC
      LIMIT 50
    `, [req.user.id, role]);

    const unreadCount = notifs.filter(n => !n.is_read).length;
    res.json({ notifications: notifs, unreadCount });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch notifications.' });
  }
});

// Mark single notification read
router.put('/:id/read', authenticate, async (req, res) => {
  try {
    await run('UPDATE notifications SET is_read = 1 WHERE id = ?', [req.params.id]);
    res.json({ message: 'Notification marked as read.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update notification.' });
  }
});

// Mark all read
router.put('/read-all', authenticate, async (req, res) => {
  try {
    const role = req.user.role;
    await run(`
      UPDATE notifications SET is_read = 1
      WHERE user_id = ? OR role_target = ? OR role_target = 'all'
    `, [req.user.id, role]);
    res.json({ message: 'All notifications marked as read.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to mark all as read.' });
  }
});

// Admin Broadcast
router.post('/broadcast', authenticate, requireRole('admin'), async (req, res) => {
  try {
    const { title, message, role_target, type, action_url } = req.body;
    if (!title || !message) {
      return res.status(400).json({ error: 'Title and message are required.' });
    }

    const notifId = 'NOTIF-BC-' + Date.now().toString(36);
    await run(`
      INSERT INTO notifications (id, user_id, role_target, title, message, type, action_url)
      VALUES (?, NULL, ?, ?, ?, ?, ?)
    `, [
      notifId, role_target || 'all', title, message, type || 'promo', action_url || '/'
    ]);

    await logAudit({
      req,
      action: 'NOTIFICATION_BROADCAST',
      affectedType: 'notification',
      affectedId: notifId,
      newValue: { title, role_target, type }
    });

    emitUpdate(req, 'notification_broadcast', { title, message, role_target });

    res.status(201).json({ message: 'Notification broadcasted successfully.', notifId });
  } catch (err) {
    res.status(500).json({ error: 'Failed to broadcast notification.' });
  }
});

module.exports = router;
