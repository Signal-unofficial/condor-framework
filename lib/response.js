const grpc = require('@grpc/grpc-js');

class Response {
  /**
   * @param {any} [message]
   * @param {grpc.Metadata} [metadata]
   */
  constructor(message, metadata) {
    if (message instanceof grpc.Metadata) {
      this._message = {};
      this._metadata = message;
      return;
    }
    this._message = message || {};
    if (metadata) {
      this._metadata = metadata;
    }
  }

  /**
   * @returns {typeof this['_message']}
   */
  getGrpcObject() {
    return this._message;
  }

  /**
   * @returns {grpc.Metadata | undefined}
   */
  getMetadata() {
    return this._metadata;
  }
}

module.exports = Response;
