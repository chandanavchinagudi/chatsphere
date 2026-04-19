const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const app = express();
const server = http.createServer(app);

// In-memory message storage (persists during server lifetime)
let messages = [];

// Simple online users tracking for bonus feature
let onlineUsers = new Map(); // socket.id => username

const io = new Server(server, {
  cors: {
    origin: "http://localhost:5173", // Vite default port
    methods: ["GET", "POST"]
  }
});

app.use(cors());
app.get('/', (req, res) => {
  res.send('✅ Real-Time Chat Backend is running!');
});

io.on('connection', (socket) => {
  console.log(`🟢 User connected: ${socket.id}`);

  // Send message history to newly connected client
  socket.emit('message history', messages);

  // User joins with username
  socket.on('join', (username) => {
    if (!username || username.trim() === '') return;
    
    const cleanUsername = username.trim();
    socket.username = cleanUsername;
    
    onlineUsers.set(socket.id, cleanUsername);
    
    // Broadcast updated online users
    io.emit('online users', Array.from(onlineUsers.values()));
    
    // Welcome message (system)
    const welcomeMsg = {
      id: Date.now(),
      username: 'System',
      text: `${cleanUsername} joined the chat`,
      timestamp: new Date().toISOString(),
      isSystem: true
    };
    messages.push(welcomeMsg);
    io.emit('chat message', welcomeMsg);
  });

  // Handle new chat message
  socket.on('chat message', (text) => {
    if (!socket.username) return;

    const message = {
      id: Date.now(),
      username: socket.username,
      text: text.trim(),
      timestamp: new Date().toISOString()
    };

    messages.push(message);
    io.emit('chat message', message); // Broadcast to everyone (including sender)
  });

  // Typing indicator
  socket.on('typing', (isTyping) => {
    if (!socket.username) return;
    socket.broadcast.emit('typing', {
      username: socket.username,
      isTyping
    });
  });

  // Disconnect handling
  socket.on('disconnect', () => {
    console.log(`🔴 User disconnected: ${socket.id}`);
    
    const username = onlineUsers.get(socket.id);
    if (username) {
      onlineUsers.delete(socket.id);
      io.emit('online users', Array.from(onlineUsers.values()));
      
      // Optional leave message
      const leaveMsg = {
        id: Date.now(),
        username: 'System',
        text: `${username} left the chat`,
        timestamp: new Date().toISOString(),
        isSystem: true
      };
      messages.push(leaveMsg);
      io.emit('chat message', leaveMsg);
    }
  });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`🚀 Backend server running on http://localhost:${PORT}`);
});