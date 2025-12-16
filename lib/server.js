const grpc = require('@grpc/grpc-js');
const fs = require('fs');
const Promise = require('bluebird');
const _ = require('lodash');
const chalk = require('chalk');
const Builder = require('./builder');
const Proxy = require('./proxy');
const load = require('./protoLoader');

/**
 * @typedef _ServerOptions
 * @prop {string} [listen]
 *
 * @typedef {_ServerOptions & Partial<ServerSslOptions>} ServerOptions
 */

/**
 * @typedef ServerSslOptions
 * @prop {fs.PathLike} [rootCert]
 * @prop {fs.PathLike} certChain
 * @prop {fs.PathLike} privateKey
 */

class Server {
  /**
   * @param {any} builder A Builder
   * @param {ServerOptions} [options]
   */
  constructor(builder, options) {
    const defaultOptions = {
      'listen': '0.0.0.0:50051',
    };

    this._validateBuilder(builder);
    /** @type {grpc.ServerCredentials} */
    this._creds = grpc.ServerCredentials.createInsecure();
    if (options && this._hasSslOptions(options)) {
      this._validateSslOptions(options);
      this._creds = this._getOptionsWithSslCredentials(options);
    }
    /** @type {boolean} */
    this._isStarted = false;
    /** @type {ServerOptions} */
    this._options = defaultOptions;
    _.assign(this._options, options);
    /** @type {Builder.Middleware[]} */
    this._middleware = builder.getMiddleware();
    /** @type {Builder.Middleware[]} */
    this._errorHandlers = builder.getErrorHandlers();
    /** @type {grpc.Server} */
    this._grpcServer = new grpc.Server();
    builder.getServices().forEach((serviceDefinition) => {
      this._addService(serviceDefinition);
    });
  }

  /**
   * @param {Builder.Service} serviceDefinition
   */
  _addService(serviceDefinition) {
    const fileToLoad = serviceDefinition.protoFileFullPath;
    const grpcObject = load(fileToLoad);
    const proxy = new Proxy(serviceDefinition, this._middleware, this._errorHandlers);
    const service = this._getServiceFromName(grpcObject, serviceDefinition.serviceFullName);
    this._grpcServer.addService(service, proxy);
  }

  /**
   * @param {grpc.GrpcObject} grpcObject
   * @param {string} serviceFullName
   * @returns {grpc.ServiceDefinition}
   */
  _getServiceFromName(grpcObject, serviceFullName) {
    /** @type {grpc.GrpcObject} */
    let service = grpcObject;
    const serviceNameComponents = serviceFullName.split('.');
    serviceNameComponents.forEach((component) => {
      service = /** @type {grpc.GrpcObject} */ (service[component]);
    });
    return (/** @type {grpc.ServiceClientConstructor} */ service).service;
  }

  /**
   * @returns {ServerOptions}
   */
  getOptions() {
    return this._options;
  }

  /**
   * @returns {this}
   */
  start() {
    if (!this._options.listen) {
      throw new Error('Server failed to start: missing port to bind');
    }
    this._grpcServer.bind(this._options.listen, this._creds);
    try {
      this._grpcServer.start();
    } catch (err) {
      this._isStarted = false;
      throw err;
    } finally {
      this._isStarted = true;
    }
    console.log(chalk.green(`Condor GRPC Server is listening at ${this._options.listen}`)); // eslint-disable-line
    return this;
  }

  /**
   * @returns {Promise<void>}
   */
  stop() {
    this._validateServerIsRunning();
    return new Promise((resolve, reject) => {
      this._grpcServer.tryShutdown((error) => {
        if (error) {
          return reject(error);
        }
        this._isStarted = false;
        resolve();
      });
    });
  }

  forceStop() {
    this._validateServerIsRunning();
    this._grpcServer.forceShutdown();
    this._isStarted = false;
  }

  /**
   * @returns {boolean}
   */
  hasStarted() {
    return this._isStarted;
  }

  /**
   * @param {any} builder
   * @returns {asserts builder is Builder}
   */
  _validateBuilder(builder) {
    if (!(builder instanceof Builder)) {
      throw new Error('Cannot perform operation: Server should be constructed with a builder');
    }
    if (builder.getServices().length === 0) {
      throw new Error('Cannot perform operation: No services have been defined');
    }
  }

  _validateServerIsRunning() {
    if (!this.hasStarted()) {
      throw new Error('Cannot perform operation: Server is not running');
    }
  }

  /**
   * @param {ServerOptions} options
   * @returns {fs.PathLike | undefined}
   */
  _hasSslOptions(options) {
    return options && (options.rootCert || options.certChain || options.privateKey);
  }

  /**
   * @param {Partial<ServerSslOptions>} options
   * @returns {asserts options is ServerSslOptions}
   */
  _validateSslOptions(options) {
    if (!(options.certChain && options.privateKey)) {
      throw new Error('Cannot perform operation: privateKey and certChain' +
        ' are required when using ssl');
    }
  }

  /**
   * @param {ServerSslOptions} options
   * @returns {grpc.ServerCredentials}
   */
  _getOptionsWithSslCredentials(options) {
    let rootCert = null;
    if (options.rootCert) {
      rootCert = this._getFileBuffer(options.rootCert);
    }

    return grpc.ServerCredentials.createSsl(rootCert, [
      {
        'cert_chain': this._getFileBuffer(options.certChain),
        'private_key': this._getFileBuffer(options.privateKey),
      },
    ]);
  }

  /**
   * @param {fs.PathLike} path
   * @returns {Buffer<ArrayBuffer>}
   */
  _getFileBuffer(path) {
    if (!fs.existsSync(path)) {
      throw new Error(`Cannot perform operation: File not found: ${path}`);
    }
    return fs.readFileSync(path);
  }
}

module.exports = Server;
