const grpc = require('@grpc/grpc-js');
const path = require('path');
const protoLoader = require('@grpc/proto-loader');

/**
 * @typedef ProtoDescription
 * @prop {string} root
 * @prop {string | undefined} file
 */

const loadOptions = {
  'keepCase': true,
  'longs': String,
  'enums': String,
  'defaults': true,
  'oneofs': true,
};

/**
 * Imitiates the functionality of grpc.loadSync
 * @param {string | string[] | ProtoDescription} protoFileName
 * @returns {grpc.GrpcObject}
 */
function load(protoFileName) {
  /** @type {string | string[]} */
  let newProtoFileName;
  if (typeof protoFileName === 'object' && !Array.isArray(protoFileName)) {
    newProtoFileName = protoFileName.file ?
      path.join(protoFileName.root, protoFileName.file) :
      protoFileName.root;
  } else {
    newProtoFileName = protoFileName;
  }
  const packageDefinition = protoLoader.loadSync(newProtoFileName, loadOptions);

  return grpc.loadPackageDefinition(packageDefinition);
}

module.exports = load;
