import React, { useState, useEffect, useRef } from 'react';
import io from 'socket.io-client';
import './App.css';

const socket = io('http://localhost:5000');

function App() {
  const [username, setUsername] = useState('');
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState([]);
  const [isConnected, setIsConnected] = useState(false);
  const [users, setUsers] = useState([]);
  const [typingUser, setTypingUser] = useState('');
  const [isJoined, setIsJoined] = useState(false);
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  useEffect(() => {
    // Socket event listeners
    socket.on('connect', () => {
      setIsConnected(true);
    });

    socket.on('disconnect', () => {
      setIsConnected(false);
    });

    socket.on('receive_message', (data) => {
      setMessages(prev => [...prev, data]);
    });

    socket.on('user_joined', (user) => {
      setMessages(prev => [...prev, {
        username: 'System',
        message: `${user} joined the chat`,
        isSystem: true
      }]);
    });

    socket.on('user_left', (user) => {
      setMessages(prev => [...prev, {
        username: 'System',
        message: `${user} left the chat`,
        isSystem: true
      }]);
    });

    socket.on('update_users', (userList) => {
      setUsers(userList);
    });

    socket.on('user_typing', (data) => {
      if (data.isTyping) {
        setTypingUser(data.username);
      } else {
        setTypingUser('');
      }
    });

    return () => {
      socket.off('connect');
      socket.off('disconnect');
      socket.off('receive_message');
      socket.off('user_joined');
      socket.off('user_left');
      socket.off('update_users');
      socket.off('user_typing');
    };
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const handleJoin = (e) => {
    e.preventDefault();
    if (username.trim()) {
      socket.emit('user_joined', username);
      setIsJoined(true);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (message.trim() && username) {
      socket.emit('send_message', {
        username,
        message: message.trim()
      });
      setMessage('');
      // Clear typing indicator
      socket.emit('typing', { username, isTyping: false });
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    }
  };

  const handleTyping = () => {
    if (username && isJoined) {
      socket.emit('typing', { username, isTyping: true });
      
      // Clear previous timeout
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      
      // Set new timeout to stop typing indicator
      typingTimeoutRef.current = setTimeout(() => {
        socket.emit('typing', { username, isTyping: false });
      }, 1000);
    }
  };

  // Only show join form if not joined AND username is empty
  if (!isJoined) {
    return (
      <div className="app">
        <div className="join-container">
          <h1>Join Chat</h1>
          <form onSubmit={handleJoin}>
            <input
              type="text"
              placeholder="Enter your username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              minLength={2}
            />
            <button type="submit">Join Chat</button>
          </form>
          <p style={{ marginTop: '1rem', color: '#666', fontSize: '0.9rem' }}>
            Enter your username and click "Join Chat" to enter the chat room
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="app">
      <div className="chat-container">
        <div className="chat-header">
          <h2>Simple Chat App</h2>
          <div className="status">
            <span className={`connection-status ${isConnected ? 'connected' : 'disconnected'}`}>
              {isConnected ? 'Connected' : 'Disconnected'}
            </span>
            <span>Users Online: {users.length}</span>
            <span style={{ fontSize: '0.8rem', opacity: '0.8' }}>Welcome, {username}!</span>
          </div>
        </div>

        <div className="chat-body">
          <div className="users-sidebar">
            <h3>Online Users ({users.length})</h3>
            <div className="users-list">
              {users.map((user, index) => (
                <div key={index} className="user-item">
                  {user}
                </div>
              ))}
            </div>
          </div>

          <div className="messages-area">
            <div className="messages-container">
              {messages.length === 0 ? (
                <div className="welcome-message">
                  <p>Welcome to the chat! Start a conversation...</p>
                </div>
              ) : (
                messages.map((msg, index) => (
                  <div key={index} className={`message ${msg.username === username ? 'own-message' : ''} ${msg.isSystem ? 'system-message' : ''}`}>
                    {!msg.isSystem && (
                      <span className="message-username">{msg.username}:</span>
                    )}
                    <span className="message-text">{msg.message}</span>
                    {!msg.isSystem && (
                      <span className="message-time">{msg.timestamp}</span>
                    )}
                  </div>
                ))
              )}
              
              {typingUser && (
                <div className="typing-indicator">
                  {typingUser} is typing...
                </div>
              )}
              
              <div ref={messagesEndRef} />
            </div>

            <form onSubmit={handleSubmit} className="message-form">
              <input
                type="text"
                placeholder="Type your message..."
                value={message}
                onChange={(e) => {
                  setMessage(e.target.value);
                  if (e.target.value.trim()) {
                    handleTyping();
                  }
                }}
                required
              />
              <button type="submit" disabled={!message.trim()}>Send</button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;