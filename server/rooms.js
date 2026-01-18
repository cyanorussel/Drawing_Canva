const DrawingState = require('./drawing-state');

class RoomManager {
  constructor() {
    this.rooms = new Map();
  }

  getOrCreateRoom(roomId) {
    if (!this.rooms.has(roomId)) {
      this.rooms.set(roomId, {
        id: roomId,
        users: new Map(),
        drawingState: new DrawingState(),
        userColors: ['#FF6B6B', '#4ECDC4', '#45B7D1', '#FFA07A', '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E2']
      });
    }
    return this.rooms.get(roomId);
  }

  addUser(roomId, userId, username) {
    const room = this.getOrCreateRoom(roomId);
    const availableColors = room.userColors.filter(color => 
      ![...room.users.values()].some(user => user.color === color)
    );
    
    const user = {
      id: userId,
      username: username || `User${room.users.size + 1}`,
      color: availableColors[0] || '#' + Math.floor(Math.random()*16777215).toString(16),
      cursor: { x: 0, y: 0 }
    };
    
    room.users.set(userId, user);
    return user;
  }

  removeUser(roomId, userId) {
    const room = this.rooms.get(roomId);
    if (!room) return;
    
    room.users.delete(userId);
    
    if (room.users.size === 0) {
      this.rooms.delete(roomId);
    }
  }

  getRoom(roomId) {
    return this.rooms.get(roomId);
  }

  getRoomUsers(roomId) {
    const room = this.rooms.get(roomId);
    return room ? Array.from(room.users.values()) : [];
  }

  updateUserCursor(roomId, userId, x, y) {
    const room = this.rooms.get(roomId);
    if (!room) return;
    
    const user = room.users.get(userId);
    if (user) {
      user.cursor = { x, y };
    }
  }
}

module.exports = RoomManager;
