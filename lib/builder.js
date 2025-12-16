const fs = require('fs');
const path = require('path');
const _ = require('lodash');

/**
 * @typedef Service
 * @prop {string} [rootProtoPath]
 * @prop {string} [protoFilePath]
 * @prop {string} protoFileFullPath
 * @prop {string} serviceName
 * @prop {string} serviceFullName
 * @prop {any} implementation
 */

/**
 * @typedef Middleware
 * @prop {Function} method
 * @prop {string} scope
 */

/**
 * @typedef BuilderOptions
 * @prop {string} [rootProtoPath]
 */

class Builder {
  /**
   * @param {BuilderOptions} [options]
   */
  constructor(options) {
    /** @type {Service[]} */
    this._services = [];
    /** @type {Middleware[]} */
    this._middleware = [];
    /** @type {Middleware[]} */
    this._errorHandlers = [];
    this._options = options || {};
  }

  /**
   * @param {string} protoFilePath
   * @param {string | Record<string, any>} serviceName
   * @param {any} [implementation]
   * @returns {this}
   */
  add(protoFilePath, serviceName, implementation) {
    protoFilePath = protoFilePath.replaceAll('\\', '/');
    /** @type {Record<string, any>} */
    let servicesToAdd;
    if (_.isString(serviceName)) {
      servicesToAdd = {};
      servicesToAdd[serviceName] = implementation;
    } else {
      servicesToAdd = serviceName;
    }
    Object.keys(servicesToAdd).forEach((serviceName) => {
      const implementation = servicesToAdd[serviceName];
      this._validateImplementation(implementation);
      const rootProtoPath = this._options.rootProtoPath;
      let protoFileFullPath = protoFilePath;
      if (rootProtoPath) {
        protoFileFullPath = path.join(rootProtoPath, protoFilePath).replaceAll('\\', '/');
      }
      this._validateFileExists(protoFileFullPath);
      const serviceFullName = `${this._getPackageName(protoFileFullPath)}.${serviceName}`;
      this._services.push({
        rootProtoPath,
        protoFilePath,
        protoFileFullPath,
        serviceName,
        serviceFullName,
        implementation,
      });
    });

    return this;
  }

  /**
   * @param {string} protoFileFullPath
   * @param {string} serviceFullName
   * @param {any} [implementation]
   * @returns {this}
   */
  addService(protoFileFullPath, serviceFullName, implementation) {
    // eslint-disable-next-line no-console
    console.warn('addService() is deprecated use add() instead');
    protoFileFullPath = protoFileFullPath.replaceAll('\\', '/');
    this._validateImplementation(implementation);
    this._validateProtoFilePath(protoFileFullPath);
    this._validateServiceFullName(serviceFullName, protoFileFullPath);
    const serviceName = this._getServiceNameFromFullName(serviceFullName);
    this._services.push({
      protoFileFullPath,
      serviceName,
      serviceFullName,
      implementation,
    });
    return this;
  }

  /**
   * @param {fs.PathLike} filePath
   */
  _validateFileExists(filePath) {
    if (!fs.existsSync(filePath)) {
      throw new Error(`Cannot perform operation: "${filePath}" not found`);
    }
  }

  /**
   * @param {string} protoFilePath
   */
  _validateProtoFilePath(protoFilePath) {
    if (!fs.existsSync(protoFilePath)) {
      throw new Error('Cannot perform operation: ProtoFilePath is not a valid file path');
    }
    if (path.extname(protoFilePath) !== '.proto') {
      throw new Error('Cannot perform operation: ProtoFile should have .proto extension');
    }
  }

  /**
   * @param {fs.PathOrFileDescriptor} protoFileFullPath
   * @returns {string}
   */
  _getPackageName(protoFileFullPath) {
    const data = fs.readFileSync(protoFileFullPath, 'utf-8');
    const packageRegex = /^package[ ]+(.+)[ ]*;/gm;
    return /** @type {RegExpExecArray} */ (packageRegex.exec(data))[1].trim();
  }

  /**
   * @param {string} serviceFullName
   * @param {fs.PathOrFileDescriptor} protoFilePath
   */
  _validateServiceFullName(serviceFullName, protoFilePath) {
    const scopes = serviceFullName.split('.');
    const data = fs.readFileSync(protoFilePath, 'utf-8');
    const packageName = scopes.slice(0, scopes.length - 1).join('.');
    this._validatePackageName(packageName, data, scopes.length);
    const serviceName = scopes[scopes.length - 1];
    this._validateServiceName(serviceName, data);
  }

  /**
   * @param {string} packageName
   * @param {string} data
   * @param {number} length
   */
  _validatePackageName(packageName, data, length) {
    const packageRegex = new RegExp(`package\\s{1,}${packageName}\\s{0,};`);
    if (!packageRegex.test(data) && length > 1) {
      throw new Error('Cannot perform operation: Package name not found');
    }
  }

  /**
   * @param {string} serviceName
   * @param {string} data
   */
  _validateServiceName(serviceName, data) {
    const serviceRegex = new RegExp(`service\\s{1,}${serviceName}\\s{0,}{`);
    if (!serviceRegex.test(data)) {
      throw new Error('Cannot perform operation: Service name not found');
    }
  }

  /**
   * @param {string} serviceFullName
   * @returns {string}
   */
  _getServiceNameFromFullName(serviceFullName) {
    const parts = serviceFullName.split('.');
    return parts[parts.length - 1];
  }

  /**
   * @param {any} method A Function
   * @param {string} [scope]
   * @returns {this}
   */
  use(method, scope = '*') {
    this._validateIsAFunction(method);
    this._middleware.push({scope, method});
    return this;
  }

  /**
   * @param {any} method A Function
   * @param {string} [scope]
   * @returns {this}
   */
  addErrorHandler(method, scope = '*') {
    this._validateIsAFunction(method);
    this._errorHandlers.push({scope, method});
    return this;
  }

  /**
   * @param {any} method
   * @returns {asserts method is Function}
   */
  _validateIsAFunction(method) {
    if (typeof method !== 'function') {
      throw Error('Cannot perform operation: No valid function received');
    }
  }

  /**
   * @param {any} implementation
   * @returns {asserts implementation is Object}
   */
  _validateImplementation(implementation) {
    if (!(implementation instanceof Object)) {
      throw new Error('Cannot perform operation: No valid implementation received');
    }
  }

  /**
   * @returns {Service[]}
   */
  getServices() {
    return this._services;
  }

  /**
   * @returns {Middleware[]}
   */
  getMiddleware() {
    return this._middleware;
  }

  /**
   * @returns {Middleware[]}
   */
  getErrorHandlers() {
    return this._errorHandlers;
  }
}

module.exports = Builder;
