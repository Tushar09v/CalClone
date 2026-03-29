export class ConflictError extends Error {
  constructor(code, message) {
    super(message);
    this.name = "ConflictError";
    this.code = code;
    this.statusCode = 409;
  }
}

export default ConflictError;
