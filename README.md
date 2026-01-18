# Real-Time Collaborative Drawing Canvas

A multi-user drawing application where multiple people can draw simultaneously with real-time synchronization.

## Features

- Real-time collaborative drawing
- Multiple drawing tools (brush, eraser)
- Color and stroke width customization
- Global undo/redo system
- Live cursor tracking for all users
- User management with unique colors
- Smooth drawing with path optimization
- Automatic reconnection handling

## Setup Instructions

### Prerequisites
- Node.js (v14 or higher)

### Installation

```bash
npm install
```

### Running the Application

```bash
npm start
```

The server will start on `http://localhost:3000`

### Development Mode

```bash
npm run dev
```

## Testing with Multiple Users

1. Start the server using `npm start`
2. Open multiple browser windows/tabs to `http://localhost:3000`
3. Enter different usernames when prompted
4. Start drawing in any window - you'll see the changes in all windows in real-time
5. Try the undo/redo buttons to see global operation history management
6. Watch cursor indicators showing where other users are drawing

## Known Limitations

- Canvas is cleared if all users disconnect
- No persistent storage - drawings are lost on server restart
- Undo/redo operates on the last operation globally, not per-user
- Eraser uses white color (assumes white canvas background)
- No mobile touch support yet

## Technical Stack

- **Frontend**: Vanilla JavaScript with HTML5 Canvas API
- **Backend**: Node.js + Express
- **Real-time**: Socket.io for WebSocket communication
- **No external drawing libraries used**

## Project Structure

```
collaborative-canvas/
├── client/
│   ├── index.html       # Main UI
│   ├── style.css        # Styling
│   ├── canvas.js        # Canvas drawing operations
│   ├── websocket.js     # WebSocket client
│   └── main.js          # Application initialization
├── server/
│   ├── server.js        # Express + Socket.io server
│   ├── rooms.js         # Room management
│   └── drawing-state.js # Canvas state management
└── package.json
```
Real Time Drawing Collaboration Canvas
