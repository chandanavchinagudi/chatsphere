import { useState, useEffect, useRef } from 'react';
import io from 'socket.io-client';

const socket = io('http://localhost:5000');

function App() {
  const [username, setUsername] = useState('');
  const [isJoined, setIsJoined] = useState(false);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [typingUser, setTypingUser] = useState('');
  const [onlineUsers, setOnlineUsers] = useState([]);

  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    socket.on('message history', (history) => setMessages(history));
    socket.on('chat message', (message) => setMessages(prev => [...prev, message]));
    socket.on('typing', ({ username, isTyping }) => {
      if (isTyping) {
        setTypingUser(username);
        setTimeout(() => setTypingUser(''), 2000);
      } else {
        setTypingUser('');
      }
    });
    socket.on('online users', (users) => setOnlineUsers(users));

    return () => socket.off();
  }, []);

  const handleJoin = (e) => {
    e.preventDefault();
    if (username.trim()) {
      setIsJoined(true);
      socket.emit('join', username.trim());
    }
  };

  const handleSend = (e) => {
    e.preventDefault();
    if (newMessage.trim()) {
      socket.emit('chat message', newMessage);
      setNewMessage('');
    }
  };

  const handleTyping = (e) => {
    setNewMessage(e.target.value);
    socket.emit('typing', true);
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => socket.emit('typing', false), 1000);
  };

  // Login Screen
  if (!isJoined) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-zinc-900 to-zinc-950 px-4">
        <div className="w-full max-w-md">
          <div className="text-center mb-12">
            <h1 className="text-6xl font-bold text-blue-500 mb-3">ChatSphere</h1>
            <p className="text-zinc-400 text-xl">Real-time Chat Application</p>
          </div>

          <form onSubmit={handleJoin} className="bg-zinc-900 p-10 rounded-3xl border border-zinc-700 shadow-2xl">
            <label className="block text-zinc-300 mb-3 text-lg">Choose your username</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="e.g. Chandana"
              className="w-full px-6 py-5 bg-zinc-800 border border-zinc-700 rounded-2xl text-xl focus:border-blue-500 outline-none"
              required
              autoFocus
            />
            <button
              type="submit"
              className="mt-8 w-full bg-blue-600 hover:bg-blue-700 py-5 rounded-2xl font-semibold text-xl transition-colors"
            >
              Join the Chat
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Main Chat Screen - Bigger Fonts
  return (
    <div className="h-screen flex flex-col bg-zinc-950">
      {/* Header */}
      <div className="bg-zinc-900 px-6 py-5 border-b border-zinc-800 flex justify-between items-center">
        <div className="flex items-center gap-4">
          <div className="text-3xl">💬</div>
          <div>
            <h1 className="text-2xl font-bold">ChatSphere</h1>
            <p className="text-emerald-400 text-base flex items-center gap-2">
              <span className="w-3 h-3 bg-emerald-400 rounded-full animate-pulse"></span>
              {onlineUsers.length} online
            </p>
          </div>
        </div>
        <div className="text-zinc-300 text-lg">👤 {username}</div>
      </div>

      {/* Messages Area - Bigger Text */}
      <div className="flex-1 overflow-y-auto p-8 space-y-7 chat-scroll">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${msg.username === username ? 'justify-end' : 'justify-start'}`}
          >
            <div className={`max-w-[75%] ${msg.username === username ? 'items-end' : 'items-start'}`}>
              {msg.username !== username && msg.username !== 'System' && (
                <p className="text-sm text-zinc-400 mb-1 ml-2">{msg.username}</p>
              )}
              <div
                className={`px-6 py-4 rounded-3xl text-lg leading-relaxed ${
                  msg.username === username
                    ? 'bg-blue-600 text-white rounded-br-none'
                    : 'bg-zinc-800 text-white rounded-bl-none'
                }`}
              >
                {msg.text}
              </div>
              <p className="text-xs text-zinc-500 mt-2 ml-3">
                {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </p>
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area - Bigger */}
      <form onSubmit={handleSend} className="p-6 bg-zinc-900 border-t border-zinc-800">
        <div className="flex gap-3 max-w-4xl mx-auto">
          <input
            type="text"
            value={newMessage}
            onChange={handleTyping}
            placeholder="Type a message..."
            className="flex-1 bg-zinc-800 border border-zinc-700 focus:border-blue-500 rounded-3xl px-7 py-5 text-lg outline-none"
          />
          <button
            type="submit"
            className="bg-blue-600 hover:bg-blue-700 px-10 rounded-3xl font-semibold text-lg transition-all active:scale-95"
          >
            Send
          </button>
        </div>
      </form>
    </div>
  );
}

export default App;