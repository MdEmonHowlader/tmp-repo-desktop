// Vercel invokes this exported request handler once per request.
// Do not call server.listen() from a serverless function.
module.exports = require("../server");
