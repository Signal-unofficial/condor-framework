const Context = require('./context');
const noResponseError = new Error('No response sent after handling error');

/**
 * @typedef {import('./builder').Middleware} MiddlewareItem
 */

/**
 * @typedef {import('./response')} Response
 */

/**
 * @typedef Elements
 * @prop {MiddlewareItem[]} middleware
 * @prop {MiddlewareItem[]} errorHandlers
 */

/**
 * @typedef ImplementationDescriptor
 * @prop {string} name
 * @prop {Record<string, any>} instance
 */

class FunctionIterator {
  /**
   * @param {any} elements An Elements
   * @param {any} context A Context
   * @param {any} implementation An ImplementationDescriptor
   */
  constructor(elements, context, implementation) {
    const args = [elements, context, implementation];
    this._validateParameters(args);
    const [newElements, newContext, newImplementation] = args;
    /** @type {MiddlewareItem[]} */
    this._middleware = newElements.middleware;
    /** @type {MiddlewareItem[]} */
    this._errorHandlers = newElements.errorHandlers;
    /** @type {Context} */
    this._context = newContext;
    /** @type {ImplementationDescriptor} */
    this._implementation = newImplementation;
    /** @type {number} */
    this._index = 0;
    /** @type {number} */
    this._errorIndex = 0;
    /** @type {Promise<any>[]} */
    this._pendingPromises = [];
  }

  /**
   * @param {any[]} args
   * @returns {asserts args is [Elements, Context, ImplementationDescriptor]}
   */
  _validateParameters(args) {
    if (args.length != 3) {
      throw new Error(`Expected 3 args, got: ${args.length}`);
    }
    const [elements, context, implementation] = args;
    const error = 'Could not create iterator:';
    if (!elements || !(elements instanceof Object)) {
      throw new Error(`${error} Elements object is required`);
    }
    if (!elements.middleware && !elements.errorHandlers) {
      throw new Error(`${error} Elements need middleware or errorHandlers property`);
    }
    if (!context || !(context instanceof Context)) {
      throw new Error(`${error} A context is required`);
    }
    if (!implementation || !(implementation instanceof Object)) {
      throw new Error(`${error} A implementation is required`);
    }
    if (!implementation.name || !implementation.instance) {
      throw new Error(`${error} Implementation needs instance and name properties`);
    }
  }

  /**
   * @param {Error | string} [error]
   * @returns {Promise<Response | undefined>}
   */
  next(error) {
    if (error) {
      return this._callErrorHandlers(error);
    }

    this._errorIndex = 0;
    if (this._isExecutionDone()) {
      return this._resolveIterator();
    }
    if (this._shouldCallImplementation()) {
      const promise = this._callImplementation();
      this._pendingPromises.push(promise);
      return promise;
    }
    return this._callMiddleware();
  }

  /**
   * @returns {Response | boolean}
   */
  _isExecutionDone() {
    return this._getResponse() || this._index > this._middleware.length;
  }

  /**
   * @returns {boolean}
   */
  _shouldCallImplementation() {
    return this._index === this._middleware.length;
  }

  /**
   * @returns {Promise<Response | undefined>}
   */
  _callImplementation() {
    this._index++;
    const implementation = this._implementation.instance;
    const propertyName = this._implementation.name;
    return Promise.resolve().then(() => {
      return implementation[propertyName].call(implementation, this._context);
    }).then((result) => {
      this._context.send(result);
      return this._getResponse();
    }).catch((error) => {
      this._pendingPromises = [];
      return this.next(error);
    });
  }

  /**
   * @returns {Promise<Response | undefined>}
   */
  _callMiddleware() {
    const middlewareItem = this._middleware[this._index++];
    return Promise.resolve().then(() => {
      return middlewareItem.method.call(middlewareItem, this._context, this.next.bind(this));
    }).then(() => {
      return this._resolveIterator();
    }).catch((error) => {
      return this.next(error);
    });
  }

  /**
   * @param {Error | string} error
   * @returns {Promise<Response | undefined>}
   */
  _callErrorHandlers(error) {
    if (this._errorIndex >= this._errorHandlers.length) {
      return Promise.reject(error);
    }
    const errorHandler = this._errorHandlers[this._errorIndex++];
    const args = [error, this._context, this.next.bind(this)];

    return Promise.resolve().then(() => {
      return errorHandler.method.call(this._errorHandlers, ...args);
    }).then(() => {
      return (this._getResponse()) ? this._resolveIterator() : this._sendNoResponse();
    }).catch((error) => {
      return (error === noResponseError) ? this._sendNoResponse() : this.next(error);
    });
  }

  /**
   * @returns {Promise<never>}
   */
  _sendNoResponse() {
    return Promise.reject(noResponseError);
  }

  /**
   * @returns {Promise<Response | undefined>}
   */
  _resolveIterator() {
    // Wait for the implementation promise to fulfill before returning the response
    return Promise.all(this._pendingPromises).then(() => {
      return this._getResponse();
    });
  }

  /**
   * @returns {Response | undefined}
   */
  _getResponse() {
    return this._context.getResponse();
  }
}

module.exports = FunctionIterator;
