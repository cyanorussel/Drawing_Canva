class Canvas {
  constructor(canvasElement) {
    this.canvas = canvasElement;
    this.ctx = canvasElement.getContext('2d', { willReadFrequently: false });
    this.isDrawing = false;
    this.currentPath = [];
    this.tool = 'brush';
    this.color = '#000000';
    this.lineWidth = 2;
    this.operations = [];
    
    this.setupCanvas();
  }

  setupCanvas() {
    const dpr = window.devicePixelRatio || 1;
    const rect = this.canvas.getBoundingClientRect();
    
    this.canvas.width = rect.width * dpr;
    this.canvas.height = rect.height * dpr;
    this.canvas.style.width = `${rect.width}px`;
    this.canvas.style.height = `${rect.height}px`;
    
    this.ctx.scale(dpr, dpr);
    this.ctx.lineCap = 'round';
    this.ctx.lineJoin = 'round';
  }

  startDrawing(x, y) {
    this.isDrawing = true;
    this.currentPath = [{ x, y }];
  }

  draw(x, y) {
    if (!this.isDrawing) return null;

    this.currentPath.push({ x, y });

    const len = this.currentPath.length;
    if (len < 2) return null;

    const current = this.currentPath[len - 1];
    const previous = this.currentPath[len - 2];

    this.ctx.beginPath();
    this.ctx.strokeStyle = this.tool === 'eraser' ? '#FFFFFF' : this.color;
    this.ctx.lineWidth = this.lineWidth;
    this.ctx.moveTo(previous.x, previous.y);
    this.ctx.lineTo(current.x, current.y);
    this.ctx.stroke();

    return {
      tool: this.tool,
      color: this.color,
      lineWidth: this.lineWidth,
      points: [previous, current]
    };
  }

  stopDrawing() {
    if (!this.isDrawing || this.currentPath.length < 2) {
      this.isDrawing = false;
      this.currentPath = [];
      return null;
    }

    this.isDrawing = false;
    const path = {
      tool: this.tool,
      color: this.color,
      lineWidth: this.lineWidth,
      points: this.currentPath
    };
    this.currentPath = [];
    
    return path;
  }

  drawPath(path) {
    if (!path || !path.points || path.points.length < 2) return;

    this.ctx.beginPath();
    this.ctx.strokeStyle = path.tool === 'eraser' ? '#FFFFFF' : path.color;
    this.ctx.lineWidth = path.lineWidth;
    this.ctx.moveTo(path.points[0].x, path.points[0].y);

    for (let i = 1; i < path.points.length; i++) {
      this.ctx.lineTo(path.points[i].x, path.points[i].y);
    }
    
    this.ctx.stroke();
  }

  drawSegment(segment) {
    if (!segment || !segment.points || segment.points.length < 2) return;

    this.ctx.beginPath();
    this.ctx.strokeStyle = segment.tool === 'eraser' ? '#FFFFFF' : segment.color;
    this.ctx.lineWidth = segment.lineWidth;
    this.ctx.moveTo(segment.points[0].x, segment.points[0].y);
    this.ctx.lineTo(segment.points[1].x, segment.points[1].y);
    this.ctx.stroke();
  }

  redrawAll(operations) {
    this.clear();
    operations.forEach(op => {
      if (op.type === 'draw') {
        this.drawPath(op);
      }
    });
  }

  clear() {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }

  setTool(tool) {
    this.tool = tool;
  }

  setColor(color) {
    this.color = color;
  }

  setLineWidth(width) {
    this.lineWidth = width;
  }

  getCoordinates(event) {
    const rect = this.canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    return { x, y };
  }
}
