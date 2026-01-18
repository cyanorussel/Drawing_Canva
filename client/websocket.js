class WebSocketClient {
  constructor() {
    this.socket = null;
    this.connected = false;
    this.userId = null;
    this.currentUser = null;
    this.pendingDraws = [];
    this.batchInterval = 16;
    this.lastBatch = Date.now();
  }

  connect(roomId, username) {
    return new Promise((resolve, reject) => {
      this.socket = io();

      this.socket.on('connect', () => {
        this.connected = true;
        this.socket.emit('join-room', { roomId, username });
      });

      this.socket.on('init', (data) => {
        this.userId = data.userId;
        this.currentUser = data.user;
        resolve(data);
      });

      this.socket.on('connect_error', (error) => {
        this.connected = false;
        reject(error);
      });

      this.socket.on('disconnect', () => {
        this.connected = false;
      });
    });
  }

  sendDrawSegment(segment) {
    if (!this.connected || !segment) return;
    
    this.pendingDraws.push(segment);
    
    const now = Date.now();
    if (now - this.lastBatch >= this.batchInterval) {
      this.flushDraws();
    }
  }

  sendDrawPath(path) {
    if (!this.connected || !path) return;
    this.socket.emit('draw', path);
  }

  flushDraws() {
    if (this.pendingDraws.length === 0) return;

    if (this.pendingDraws.length === 1) {
      this.socket.emit('draw', this.pendingDraws[0]);
    } else {
      const mergedPath = {
        tool: this.pendingDraws[0].tool,
        color: this.pendingDraws[0].color,
        lineWidth: this.pendingDraws[0].lineWidth,
        points: []
      };

      this.pendingDraws.forEach((segment, index) => {
        if (index === 0) {
          mergedPath.points.push(segment.points[0]);
        }
        mergedPath.points.push(segment.points[1]);
      });

      this.socket.emit('draw', mergedPath);
    }

    this.pendingDraws = [];
    this.lastBatch = Date.now();
  }

  sendCursorMove(x, y) {
    if (!this.connected) return;
    this.socket.emit('cursor-move', { x, y });
  }

  requestUndo() {
    if (!this.connected) return;
    this.socket.emit('undo');
  }

  requestRedo() {
    if (!this.connected) return;
    this.socket.emit('redo');
  }

  requestClear() {
    if (!this.connected) return;
    this.socket.emit('clear');
  }

  onDraw(callback) {
    this.socket.on('draw', callback);
  }

  onUserJoined(callback) {
    this.socket.on('user-joined', callback);
  }

  onUserLeft(callback) {
    this.socket.on('user-left', callback);
  }

  onCursorMove(callback) {
    this.socket.on('cursor-move', callback);
  }

  onUndo(callback) {
    this.socket.on('undo', callback);
  }

  onRedo(callback) {
    this.socket.on('redo', callback);
  }

  onClear(callback) {
    this.socket.on('clear', callback);
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.connected = false;
    }
  }
}
