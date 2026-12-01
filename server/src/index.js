const http = require('http');
const express = require('express');
const path = require('path');
const { Server } = require('socket.io');

const { app, prepare } = require('./app');

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE']
  }
});

app.set('io', io);

// Serve frontend build if dist exists
const distPath = path.join(__dirname, '../../client/dist');
app.use(express.static(distPath));
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api') || req.path.startsWith('/socket.io')) {
    return next();
  }
  const indexPath = path.join(distPath, 'index.html');
  res.sendFile(indexPath, (err) => {
    if (err) next();
  });
});

// Socket.IO event handlers
io.on('connection', (socket) => {
  console.log('Socket client connected:', socket.id);

  socket.on('join_station', (stationId) => {
    socket.join(`station_${stationId}`);
  });

  socket.on('disconnect', () => {
    // console.log('Socket client disconnected:', socket.id);
  });
});

const PORT = Number(process.env.PORT) || 5000;

// Initialize & Seed Database, then listen
prepare().then(() => {
  server.listen(PORT, () => {
    console.log(`=======================================================`);
    console.log(`⚡ Telangana EV Portal Backend is running on port ${PORT}`);
    console.log(`🌐 API Base: http://localhost:${PORT}/api`);
    console.log(`=======================================================`);
  });
}).catch(err => {
  console.error('Fatal initialization error:', err);
  process.exit(1);
});
