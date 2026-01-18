class DrawingState {
  constructor() {
    this.operations = [];
    this.redoStack = [];
  }

  addOperation(operation) {
    this.operations.push(operation);
    this.redoStack = [];
    return this.operations.length - 1;
  }

  undo() {
    if (this.operations.length === 0) return null;
    
    const operation = this.operations.pop();
    this.redoStack.push(operation);
    return operation;
  }

  redo() {
    if (this.redoStack.length === 0) return null;
    
    const operation = this.redoStack.pop();
    this.operations.push(operation);
    return operation;
  }

  getOperations() {
    return this.operations;
  }

  clear() {
    this.operations = [];
    this.redoStack = [];
  }
}

module.exports = DrawingState;
