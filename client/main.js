let canvas;
let wsClient;
let operations = [];
let users = new Map();
let cursorUpdateThrottle = 50;
let lastCursorUpdate = 0;

async function init() {
  const canvasElement = document.getElementById('canvas');
  canvas = new Canvas(canvasElement);
  wsClient = new WebSocketClient();

  const username = prompt('Enter your username:') || 'Anonymous';
  
  try {
    const initData = await wsClient.connect('default', username);
    operations = initData.operations || [];
    
    initData.users.forEach(user => {
      users.set(user.id, user);
      if (user.id !== wsClient.userId) {
        addUserToList(user);
      }
    });

    updateUserInfo(initData.user);
    canvas.redrawAll(operations);
    setupEventListeners();
    setupWebSocketListeners();
  } catch (error) {
    console.error('Connection failed:', error);
    alert('Failed to connect to server');
  }
}

function setupEventListeners() {
  const canvasElement = document.getElementById('canvas');

  canvasElement.addEventListener('mousedown', (e) => {
    const { x, y } = canvas.getCoordinates(e);
    canvas.startDrawing(x, y);
  });

  canvasElement.addEventListener('mousemove', (e) => {
    const { x, y } = canvas.getCoordinates(e);
    
    const now = Date.now();
    if (now - lastCursorUpdate > cursorUpdateThrottle) {
      wsClient.sendCursorMove(x, y);
      lastCursorUpdate = now;
    }

    const segment = canvas.draw(x, y);
    if (segment) {
      wsClient.sendDrawSegment(segment);
    }
  });

  canvasElement.addEventListener('mouseup', () => {
    const path = canvas.stopDrawing();
    if (path) {
      wsClient.flushDraws();
    }
  });

  canvasElement.addEventListener('mouseleave', () => {
    if (canvas.isDrawing) {
      const path = canvas.stopDrawing();
      if (path) {
        wsClient.flushDraws();
      }
    }
  });

  document.getElementById('brush').addEventListener('click', () => {
    canvas.setTool('brush');
    setActiveTool('brush');
  });

  document.getElementById('eraser').addEventListener('click', () => {
    canvas.setTool('eraser');
    setActiveTool('eraser');
  });

  document.getElementById('color').addEventListener('change', (e) => {
    canvas.setColor(e.target.value);
  });

  document.getElementById('lineWidth').addEventListener('input', (e) => {
    canvas.setLineWidth(parseInt(e.target.value));
    document.getElementById('lineWidthValue').textContent = e.target.value;
  });

  document.getElementById('undo').addEventListener('click', () => {
    wsClient.requestUndo();
  });

  document.getElementById('redo').addEventListener('click', () => {
    wsClient.requestRedo();
  });

  document.getElementById('clear').addEventListener('click', () => {
    if (confirm('Clear the entire canvas for all users?')) {
      wsClient.requestClear();
    }
  });

  window.addEventListener('resize', () => {
    canvas.setupCanvas();
    canvas.redrawAll(operations);
  });
}

function setupWebSocketListeners() {
  wsClient.onDraw((data) => {
    operations.push(data);
    canvas.drawPath(data);
  });

  wsClient.onUserJoined((user) => {
    users.set(user.id, user);
    addUserToList(user);
  });

  wsClient.onUserLeft((userId) => {
    users.delete(userId);
    removeUserFromList(userId);
    removeCursor(userId);
  });

  wsClient.onCursorMove(({ userId, x, y }) => {
    const user = users.get(userId);
    if (user) {
      updateCursor(userId, x, y, user.color);
    }
  });

  wsClient.onUndo((operation) => {
    const index = operations.findIndex(op => 
      op.timestamp === operation.timestamp && op.userId === operation.userId
    );
    if (index !== -1) {
      operations.splice(index, 1);
    }
    canvas.redrawAll(operations);
  });

  wsClient.onRedo((operation) => {
    operations.push(operation);
    canvas.redrawAll(operations);
  });

  wsClient.onClear(() => {
    operations = [];
    canvas.clear();
  });
}

function setActiveTool(tool) {
  document.querySelectorAll('.tool').forEach(el => el.classList.remove('active'));
  document.getElementById(tool).classList.add('active');
}

function updateUserInfo(user) {
  document.getElementById('currentUser').textContent = user.username;
  document.getElementById('currentUser').style.color = user.color;
}

function addUserToList(user) {
  const usersList = document.getElementById('usersList');
  const userDiv = document.createElement('div');
  userDiv.id = `user-${user.id}`;
  userDiv.className = 'user-item';
  userDiv.innerHTML = `<span class="user-indicator" style="background-color: ${user.color}"></span>${user.username}`;
  usersList.appendChild(userDiv);
}

function removeUserFromList(userId) {
  const userDiv = document.getElementById(`user-${userId}`);
  if (userDiv) {
    userDiv.remove();
  }
}

function updateCursor(userId, x, y, color) {
  let cursor = document.getElementById(`cursor-${userId}`);
  
  if (!cursor) {
    cursor = document.createElement('div');
    cursor.id = `cursor-${userId}`;
    cursor.className = 'remote-cursor';
    cursor.style.borderColor = color;
    document.body.appendChild(cursor);
  }

  const canvasRect = document.getElementById('canvas').getBoundingClientRect();
  cursor.style.left = `${canvasRect.left + x}px`;
  cursor.style.top = `${canvasRect.top + y}px`;
  cursor.style.display = 'block';
}

function removeCursor(userId) {
  const cursor = document.getElementById(`cursor-${userId}`);
  if (cursor) {
    cursor.remove();
  }
}

window.addEventListener('DOMContentLoaded', init);
