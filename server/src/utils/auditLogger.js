const { run } = require('../db');

const logAudit = async ({ req, action, affectedType, affectedId, oldValue, newValue }) => {
  try {
    const userId = req && req.user ? req.user.id : 'SYSTEM';
    const userName = req && req.user ? req.user.name : 'System Automation';
    const userRole = req && req.user ? req.user.role : 'system';
    const ip = req ? (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '127.0.0.1') : '127.0.0.1';

    const logId = 'AUD-' + Date.now().toString(36) + Math.random().toString(36).substring(2, 5);

    await run(`
      INSERT INTO audit_logs (id, user_id, user_name, user_role, action, affected_record_type, affected_record_id, old_value, new_value, ip_address)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      logId,
      userId,
      userName,
      userRole,
      action,
      affectedType || null,
      affectedId || null,
      typeof oldValue === 'object' ? JSON.stringify(oldValue) : (oldValue ? String(oldValue) : null),
      typeof newValue === 'object' ? JSON.stringify(newValue) : (newValue ? String(newValue) : null),
      ip
    ]);
  } catch (err) {
    console.error('Audit log failed:', err.message);
  }
};

module.exports = { logAudit };
