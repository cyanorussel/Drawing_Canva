# Architecture Documentation

## Overview

This collaborative drawing application uses a client-server architecture with WebSocket-based real-time communication. The system maintains a global operation history that allows any user to undo/redo operations performed by any other user.

## Data Flow Diagram

```
User A Browser                  Server                    User B Browser
    |                             |                             |
    |---[draw event]------------->|                             |
    |   {tool, color, points}     |                             |
    |                             |                             |
    |                             |--[broadcast draw]---------->|
    |                             |   {userId, timestamp, ...}  |
    |                             |                             |
    |                             |   [Store in history]        |
    |                             |                             |
    |<--[confirm draw]------------|                             |
    |                             |                             |
    |---[undo request]----------->|                             |
    |                             |                             |
    |                             |   [Pop from history]        |
    |                             |   [Add to redo stack]       |
    |                             |                             |
    |<--[undo operation]----------|--[undo operation]---------->|
    |   [Redraw canvas]           |   [Redraw canvas]           |
```

## WebSocket Protocol

### Client to Server Events

**join-room**
```javascript
{
  roomId: string,
  username: string
}
```
Sent when a user connects to join a drawing room.

**draw**
```javascript
{
  tool: 'brush' | 'eraser',
  color: string,
  lineWidth: number,
  points: [{x: number, y: number}, ...]
}
```
Sent when a user completes a drawing stroke or during active drawing (batched).

**cursor-move**
```javascript
{
  x: number,
  y: number
}
```
Sent periodically (throttled to 50ms) to show cursor position to other users.

**undo**
```javascript
{}
```
Request to undo the last global operation.

**redo**
```javascript
{}
```
Request to redo the last undone operation.

**clear**
```javascript
{}
```
Request to clear the entire canvas for all users.

### Server to Client Events

**init**
```javascript
{
  userId: string,
  user: { id, username, color, cursor },
  users: [{ id, username, color, cursor }, ...],
  operations: [{ type, userId, timestamp, ... }, ...]
}
```
Sent to newly connected client with initial state.

**draw**
```javascript
{
  type: 'draw',
  userId: string,
  timestamp: number,
  tool: string,
  color: string,
  lineWidth: number,
  points: [...]
}
```
Broadcast to all other users when someone draws.

**user-joined**
```javascript
{
  id: string,
  username: string,
  color: string,
  cursor: { x, y }
}
```
Broadcast when a new user joins.

**user-left**
```javascript
userId: string
```
Broadcast when a user disconnects.

**cursor-move**
```javascript
{
  userId: string,
  x: number,
  y: number
}
```
Broadcast cursor position updates.

**undo/redo**
```javascript
{
  type: 'draw',
  userId: string,
  timestamp: number,
  ...operationData
}
```
Broadcast to all users to synchronize undo/redo.

**clear**
```javascript
{}
```
Broadcast to clear all canvases.

## Undo/Redo Strategy

### Global Operation History

The system maintains a single operation history shared across all users, stored on the server:

```javascript
class DrawingState {
  operations = [];    // Main operation stack
  redoStack = [];     // Redo operations
}
```

### How It Works

1. **Drawing Operation**: When any user draws, the operation is:
   - Added to the server's operation history
   - Broadcast to all connected clients
   - Rendered on all canvases

2. **Undo Request**: When any user clicks undo:
   - Server pops the last operation from history
   - Moves it to the redo stack
   - Broadcasts the undo event to ALL clients
   - Each client redraws the entire canvas from remaining operations

3. **Redo Request**: When any user clicks redo:
   - Server pops from redo stack
   - Pushes back to operation history
   - Broadcasts redo event to ALL clients
   - Each client redraws canvas with restored operation

### Conflict Resolution

The strategy for handling conflicts is **last-operation-wins**:

- Operations are timestamped when received by the server
- Undo always removes the most recent operation globally
- If User A undoes while User B is drawing, User B's drawing is unaffected
- The redo stack is cleared when any new drawing operation occurs

This approach prioritizes simplicity and consistency over per-user undo stacks.

### Trade-offs

**Advantages**:
- Simple to implement and reason about
- Consistent state across all clients
- No complex conflict resolution needed

**Disadvantages**:
- Users can undo others' work
- No per-user undo history
- Frequent undo/redo during active drawing can be disruptive

## Performance Decisions

### 1. Canvas Rendering Optimization

**Device Pixel Ratio Scaling**
```javascript
const dpr = window.devicePixelRatio || 1;
canvas.width = rect.width * dpr;
canvas.height = rect.height * dpr;
ctx.scale(dpr, dpr);
```
Ensures sharp rendering on high-DPI displays without performance penalty.

**Path Optimization**
Drawing operations collect points into paths rather than individual segments, reducing the number of operations stored and broadcast.

### 2. Event Batching

**Draw Event Batching**
```javascript
batchInterval = 16ms  // ~60fps
```
Instead of sending every mousemove event (which can fire 100+ times/second), we batch draw segments and send them at most every 16ms. This:
- Reduces network traffic by ~85%
- Maintains smooth visual experience
- Merges consecutive segments into single paths

**Cursor Position Throttling**
```javascript
cursorUpdateThrottle = 50ms
```
Cursor positions are throttled to 20 updates/second maximum, balancing responsiveness with bandwidth.

### 3. Client-Side Prediction

Users see their own drawings immediately without waiting for server confirmation. The client:
1. Renders the stroke locally
2. Sends data to server
3. Server broadcasts to others

This provides zero-latency drawing for the active user while maintaining synchronization.

### 4. Efficient Redrawing

When undo/redo occurs, instead of storing bitmap snapshots:
- Clear the canvas
- Replay all operations from history
- Uses canvas API's efficient path rendering

This approach:
- Uses minimal memory (only operation data)
- Scales to thousands of operations
- Maintains perfect accuracy

## Why Socket.io Over Native WebSockets

Socket.io was chosen for several reasons:

1. **Automatic Reconnection**: Built-in reconnection logic with exponential backoff
2. **Fallback Support**: Falls back to HTTP long-polling if WebSocket unavailable
3. **Room Support**: Native room/namespace concept simplifies multi-room architecture
4. **Event-Based API**: More intuitive than raw WebSocket message parsing
5. **Binary Support**: Efficient for future binary protocol implementation
6. **Production-Ready**: Battle-tested in production environments

The overhead is minimal (~15KB gzipped) and the reliability features are worth it for a real-time collaborative app.

## Scaling Considerations

### Current Limitations

- Single server instance
- In-memory storage only
- No persistence layer

### How to Scale to 1000+ Concurrent Users

1. **Horizontal Scaling**
   - Use Redis adapter for Socket.io to share events across multiple Node.js instances
   - Load balancer with sticky sessions
   - Multiple server processes (PM2 cluster mode)

2. **Operation History**
   - Move to Redis or MongoDB for persistent storage
   - Implement operation log trimming (keep last N operations)
   - Snapshot system: store full canvas state periodically

3. **Room Optimization**
   - Limit users per room (e.g., 50 max)
   - Multiple independent rooms instead of single shared canvas
   - Room-based sharding across servers

4. **Network Optimization**
   - Binary protocol instead of JSON (Protocol Buffers)
   - Compression for operation payloads
   - Delta encoding for path points

5. **Canvas Optimization**
   - OffscreenCanvas for background rendering
   - Web Workers for operation processing
   - Layer-based rendering to avoid full redraws

Example Redis scaling setup:
```javascript
const redisAdapter = require('@socket.io/redis-adapter');
const { createClient } = require('redis');

const pubClient = createClient({ url: 'redis://localhost:6379' });
const subClient = pubClient.duplicate();

io.adapter(redisAdapter(pubClient, subClient));
```

This would allow multiple server instances to share the same drawing state and handle 1000+ users distributed across servers.
