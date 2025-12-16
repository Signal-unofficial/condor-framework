const Promise = require('bluebird');

/**
 * @typedef Message
 * @prop {string} message
 */

/**
 * @typedef {InstanceType<typeof import('../../lib/context')>} Context
 */

class Repeater {
  /**
   * @param {Context} ctx
   * @returns {Message}
   */
  simple(ctx) {
    return this._buildResponse(ctx.req.message);
  }

  /**
   * @param {Context} ctx
   * @returns {Promise<Message>}
   */
  streamToServer(ctx) {
    let messages = '';
    return new Promise((resolve) => {
      ctx.on('data', (/** @type {Message} */ data) => {
        messages = messages.concat(data.message);
      });
      ctx.on('end', () => {
        resolve(this._buildResponse(messages));
      });
    });
  }

  /**
   * @param {Context} ctx
   */
  streamToClient(ctx) {
    const message = ctx.req.message;
    ctx.write(this._buildResponse(message));
    ctx.write(this._buildResponse(message));
    ctx.end();
  }

  /**
   * @param {Context} ctx
   */
  bidirectionalStream(ctx) {
    ctx.on('data', (/** @type {Message} */ data) => {
      ctx.write(this._buildResponse(data.message));
    });
    ctx.on('end', () => {
      ctx.end();
    });
  }

  /**
   * @param {string} message
   * @returns {Message}
   */
  _buildResponse(message) {
    return {'message': `You sent: '${message}'.`};
  }
}

module.exports = Repeater;
