const express = require('express');
const http = require('http');
const socketIO = require('socket.io');
const path = require('path');
const RoomManager = require('./rooms');

const app = express();
const server = http.createServer(app);
const io = socketIO(server);

const roomManager = new RoomManager();
const DEFAULT_ROOM = 'default';

app.use(express.static(path.join(__dirname, '../client')));

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../client/index.html'));
});

io.on('connection', (socket) => {
  let currentRoom = DEFAULT_ROOM;
  let currentUser = null;

  socket.on('join-room', ({ roomId, username }) => {
    currentRoom = roomId || DEFAULT_ROOM;
    socket.join(currentRoom);

    currentUser = roomManager.addUser(currentRoom, socket.id, username);
    const room = roomManager.getRoom(currentRoom);

    socket.emit('init', {
      userId: socket.id,
      user: currentUser,
      users: roomManager.getRoomUsers(currentRoom),
      operations: room.drawingState.getOperations()
    });

    socket.to(currentRoom).emit('user-joined', currentUser);
  });

  socket.on('draw', (data) => {
    const room = roomManager.getRoom(currentRoom);
    if (!room) return;

    const operation = {
      type: 'draw',
      userId: socket.id,
      timestamp: Date.now(),
      ...data
    };

    room.drawingState.addOperation(operation);
    socket.to(currentRoom).emit('draw', operation);
  });

  socket.on('cursor-move', ({ x, y }) => {
    roomManager.updateUserCursor(currentRoom, socket.id, x, y);
    socket.to(currentRoom).emit('cursor-move', {
      userId: socket.id,
      x,
      y
    });
  });

  socket.on('undo', () => {
    const room = roomManager.getRoom(currentRoom);
    if (!room) return;

    const operation = room.drawingState.undo();
    if (operation) {
      io.to(currentRoom).emit('undo', operation);
    }
  });

  socket.on('redo', () => {
    const room = roomManager.getRoom(currentRoom);
    if (!room) return;

    const operation = room.drawingState.redo();
    if (operation) {
      io.to(currentRoom).emit('redo', operation);
    }
  });

  socket.on('clear', () => {
    const room = roomManager.getRoom(currentRoom);
    if (!room) return;

    room.drawingState.clear();
    io.to(currentRoom).emit('clear');
  });

  socket.on('disconnect', () => {
    if (currentUser) {
      roomManager.removeUser(currentRoom, socket.id);
      socket.to(currentRoom).emit('user-left', socket.id);
    }
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
