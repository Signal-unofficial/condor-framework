class Spy {

  /**
   * @param {string} [name]
   * @returns {jasmine.Spy<jasmine.Func>}
   */
  static create(name) {
    return jasmine.createSpy(name);
  }

  /**
   * @param {any} [value]
   * @param {string} [name]
   * @returns {jasmine.Spy<jasmine.Func>}
   */
  static resolve(value, name) {
    return jasmine.createSpy(name).and.callFake(() => Promise.resolve(value));
  }
  
  /**
   * @param {any} [value]
   * @param {string} [name]
   * @returns {jasmine.Spy<jasmine.Func>}
   */
  static reject(value = new Error(), name) {
    return jasmine.createSpy(name).and.callFake(() => Promise.reject(value));
  }

  /**
   * @param {any} [value]
   * @param {string} [name]
   * @returns {jasmine.Spy<jasmine.Func>}
   */
  static returnValue(value, name) {
    return jasmine.createSpy(name).and.returnValue(value);
  }

  /**
   * @param  {...any} values
   * @returns {jasmine.Spy<jasmine.Func>}
   */
  static returnValues(...values) {
    return jasmine.createSpy().and.returnValues(...values);
  }

  /**
   * @param {string | Error} message
   * @returns {jasmine.Spy<jasmine.Func>}
   */
  static throwError(message) {
    return jasmine.createSpy().and.throwError(message);
  }

  /**
   * @param {jasmine.Func} fn
   * @param {string} [name]
   * @returns {jasmine.Spy<jasmine.Func>}
   */
  static callFake(fn, name) {
    return jasmine.createSpy(name).and.callFake(fn);
  }

}

module.exports = Spy;
