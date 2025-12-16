const path = require('path');
const Spy = require('./spy');

/**
 * @typedef {import('../../lib/builder').Middleware} Middleware
 */

/**
 * @typedef {import('../../lib/context')} Context
 */

/**
 * @typedef {import('../../lib/response')} Response
 */

class PersonServiceMock {
  /**
   * @param  {...any} args
   */
  list(...args) {} // eslint-disable-line
  get() {} // eslint-disable-line
  delete() {} // eslint-disable-line
}

class GreeterServiceMock {
  sayHello() {} // eslint-disable-line
  sayGoodbye() {} // eslint-disable-line
}

class GreeterSubclassServiceMock extends GreeterServiceMock {
  sayGoodDay() {} // eslint-disable-line
  sayGoodNight() {} // eslint-disable-line
}

class GreeterSubSubclassServiceMock extends GreeterSubclassServiceMock {}

class MiddlewareMock {
  constructor() {
    /** @type {Middleware} */
    this.globalMiddleware = {'scope': '*', 'method': Spy.callFake(middleware)};
    /** @type {Middleware} */
    this.packageMiddleware = {'scope': 'testapp', 'method': Spy.callFake(middleware)};
    /** @type {Middleware} */
    this.packageMiddleware2 = {'scope': 'greeter', 'method': Spy.callFake(middleware)};
    /** @type {Middleware} */
    this.packageMiddleware3 = {'scope': 'PersonService', 'method': Spy.callFake(middleware)};
    /** @type {Middleware} */
    this.serviceMiddleware = {'scope': 'testapp.PersonService', 'method': Spy.callFake(middleware)};
    /** @type {Middleware} */
    this.serviceMiddleware2 = {'scope': 'testapp.GreeterService',
      'method': Spy.callFake(middleware)};
    /** @type {Middleware} */
    this.methodMiddleware = {'scope': 'testapp.PersonService.list',
      'method': Spy.callFake(middleware)};
    /** @type {Middleware} */
    this.methodMiddleware2 = {'scope': 'testapp.PersonService.get',
      'method': Spy.callFake(middleware)};
    /** @type {Middleware[]} */
    this.middleware = [
      this.globalMiddleware,
      this.packageMiddleware,
      this.packageMiddleware2,
      this.packageMiddleware3,
      this.serviceMiddleware,
      this.serviceMiddleware2,
      this.methodMiddleware,
      this.methodMiddleware2,
    ];
  }
}

class ErrorHandlerMock {
  constructor() {
    /** @type {Middleware} */
    this.globalErrorHandler = {'scope': '*', 'method': Spy.callFake(errorHandler)};
    /** @type {Middleware} */
    this.packageErrorHandler = {'scope': 'testapp', 'method': Spy.callFake(errorHandler)};
    /** @type {Middleware} */
    this.packageErrorHandler2 = {'scope': 'greeter', 'method': Spy.callFake(errorHandler)};
    /** @type {Middleware} */
    this.packageErrorHandler3 = {'scope': 'PersonService',
      'method': Spy.callFake(errorHandler)};
    /** @type {Middleware} */
    this.serviceErrorHandler = {'scope': 'testapp.PersonService',
      'method': Spy.callFake(errorHandler)};
    /** @type {Middleware} */
    this.serviceErrorHandler2 = {'scope': 'testapp.GreeterService',
      'method': Spy.callFake(errorHandler)};
    /** @type {Middleware} */
    this.methodErrorHandler = {'scope': 'testapp.PersonService.list',
      'method': Spy.callFake(errorHandler)};
    /** @type {Middleware} */
    this.methodErrorHandler2 = {'scope': 'testapp.PersonService.get',
      'method': Spy.callFake(errorHandler)};
    /** @type {Middleware[]} */
    this.errorHandlers = [
      this.globalErrorHandler,
      this.packageErrorHandler,
      this.packageErrorHandler2,
      this.packageErrorHandler3,
      this.serviceErrorHandler,
      this.serviceErrorHandler2,
      this.methodErrorHandler,
      this.methodErrorHandler2,
    ];
  }
}

class Mocks {
  static getServer() {
    const server = {
      'addService': Spy.create('addService'),
      'bind': Spy.create('bind'),
      'start': Spy.create('start').and.callFake(() => {
        return server;
      }),
      'hasStarted': Spy.create('hasStarted'),
      'tryShutdown': Spy.create('tryShutdown').and.callFake((callback) => {
        callback();
      }),
      'forceShutdown': Spy.create('forceShutdown'),
      'forceStop': Spy.create('forceStop'),
    };
    return server;
  }

  /**
   * @param {any} serverMock
   * @returns {{ Server: jasmine.Spy<jasmine.Func> }}
   */
  static getGrpc(serverMock) {
    return {
      'Server': Spy.returnValue(serverMock),
    };
  }

  /**
   * @param {string} name
   * @param {number} value
   * @returns {Promise<object>}
   */
  static _createProto(name, value) {
    return Promise.resolve({
      'testapp': {
        [name]: {
          'service': {'a': value},
        },
      },
    });
  }

  /**
   * @param {any} serverMock
   * @returns {{'load': (filePath: string | { root: string; file: string; }) => Promise<object>}}
   */
  static getProtoLoader(serverMock) {
    return {
      'load': (/** @type {string | { root: string; file: string; }} */ filePath) => {
        if (typeof filePath === 'object') {
          filePath = path.join(filePath.root, filePath.file);
        }
        if (filePath.replaceAll('\\', '/') === 'spec/protos/testapp/person.proto') {
          return Mocks._createProto('PersonService', 1);
        }
        return Mocks._createProto('GreeterService', 2);
      },
    };
  }

  /**
   * @returns {PersonServiceMock}
   */
  static getPersonService() {
    const personServiceMock = new PersonServiceMock();
    spyOn(personServiceMock, 'list');
    spyOn(personServiceMock, 'get');
    spyOn(personServiceMock, 'delete');
    return personServiceMock;
  }

  /**
   * @returns {GreeterServiceMock}
   */
  static getGreeterService() {
    const greeterServiceMock = new GreeterServiceMock();
    spyOn(greeterServiceMock, 'sayHello');
    spyOn(greeterServiceMock, 'sayGoodbye');
    return greeterServiceMock;
  }

  /**
   * @returns {GreeterSubSubclassServiceMock}
   */
  static getGreeterSubSubclass() {
    return new GreeterSubSubclassServiceMock();
  }

  /**
   * @returns {MiddlewareMock}
   */
  static getMiddleware() {
    return new MiddlewareMock();
  }

  /**
   * @returns {ErrorHandlerMock}
   */
  static getErrorHandlers() {
    return new ErrorHandlerMock();
  }
}

/**
 * @param {Context} context
 * @param {(error?: Error) => Promise<Response | undefined>} next
 */
function middleware(context, next) {
  return next();
}

/**
 * @param {Error | undefined} error
 * @param {Context} context
 * @param {(error?: Error) => Promise<Response | undefined>} next
 */
function errorHandler(error, context, next) {
  return next(error);
}

module.exports = Mocks;
