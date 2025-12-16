const grpc = require('@grpc/grpc-js');
const Response = require('./response');

/**
 * @typedef ContextCaller
 * @prop {any} [request]
 * @prop {any} [metadata]
 * @prop {(...args: any[]) => any} [write]
 * @prop {(...args: any[]) => any} [on]
 * @prop {(...args: any[]) => any} [end]
 */

class Context {
  /**
   * @param {ContextCaller} call
   * @param {any} [properties]
   */
  constructor(call, properties) {
    /** @type {ContextCaller} */
    this.call = call;
    this.properties = properties;
    this.req = this.request = this.call.request;
    this.meta = this.metadata = this.call.metadata;
    this.status = grpc.status;
  }

  /**
   * @param {Parameters<Exclude<this['call']['write'], undefined>>} args
   * @returns {ReturnType<this['call']['write']> | undefined}
   */
  write(...args) {
    return this.call.write?.call(this.call, ...args);
  }

  /**
   * @param {Parameters<Exclude<this['call']['on'], undefined>>} args
   * @returns {ReturnType<this['call']['on']>}
   */
  on(...args) {
    return this.call.on?.call(this.call, ...args);
  }

  /**
   * @param {Parameters<Exclude<this['call']['end'], undefined>>} args
   * @returns {ReturnType<this['call']['end']>}
   */
  end(...args) {
    return this.call.end?.call(this.call, ...args);
  }

  /**
   * @param {any} message
   * @param {grpc.Metadata} [metadata]
   */
  send(message, metadata) {
    if (message instanceof Response) {
      this._response = message;
      return;
    }
    this._response = new Response(message, metadata);
  }

  /**
   * @returns {Response | undefined}
   */
  getResponse() {
    return this._response;
  }
}

module.exports = Context;
