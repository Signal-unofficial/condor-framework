const Builder = require('./builder');
const Server = require('./server');

/**
 * @typedef _CondorCustomOptions
 * @prop {string} [host]
 * @prop {string} [port]
 *
 * @typedef {Server.ServerOptions & _CondorCustomOptions} CondorCustomOptions
 */

class Condor {
  /**
   * @param {CondorCustomOptions} [customOptions]
   */
  constructor(customOptions) {
    /** @type {Server.ServerOptions | undefined} */
    let options;
    if (customOptions) {
      if (customOptions.listen) {
        options = {'listen': customOptions.listen};
      } else {
        const host = customOptions.host || '0.0.0.0';
        const port = customOptions.port || '50051';
        options = {'listen': `${host}:${port}`};
      }
    }
    /** @type {Builder} */
    this._builder = new Builder();
    /** @type {Server.ServerOptions | undefined} */
    this._options = options;
  }

  /**
   * @param {Parameters<Builder['add']>} args
   * @returns {this}
   */
  add(...args) {
    this._validateServerHasNotStarted();
    this._builder.add(...args);
    return this;
  }

  /**
   * @param {Parameters<Builder['addService']>} args
   * @returns {this}
   */
  addService(...args) {
    this._validateServerHasNotStarted();
    this._builder.addService(...args);
    return this;
  }

  /**
   * @param {Parameters<Builder['use']>} args
   * @returns {this}
   */
  use(...args) {
    this._validateServerHasNotStarted();
    this._builder.use(...args);
    return this;
  }

  /**
   * @param {Parameters<Builder['addErrorHandler']>} args
   * @returns {this}
   */
  addErrorHandler(...args) {
    this._validateServerHasNotStarted();
    this._builder.addErrorHandler(...args);
    return this;
  }

  /**
   * @returns {this}
   */
  start() {
    this._server = new Server(this._builder, this._options).start();
    return this;
  }

  /**
   * @returns {boolean}
   */
  hasStarted() {
    if (this._server) {
      return this._server.hasStarted();
    }
    return false;
  }

  _validateServerHasNotStarted() {
    if (this.hasStarted()) {
      throw new Error('Cannot perform operation: Server has already started');
    }
  }

  stop() {
    if (this._server) {
      return this._server.stop();
    }
    return Promise.resolve();
  }

  forceStop() {
    if (this._server) {
      this._server.forceStop();
    }
  }
}

module.exports = Condor;
