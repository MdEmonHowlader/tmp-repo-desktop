const Compression = require("./lib/compression");

function createAndStartCompression(source) {
    return new Compression(source, `${source}.zip`);
}

module.exports = {
    createAndStartCompression
};
