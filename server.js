const http = require("http");
const fs = require("fs");
const path = require("path");

const port = process.env.PORT || 3000;

function handler(request, response) {
    let fileName = "compressor.html";

    // Ignore query strings when matching assets (for example, cache busters).
    const pathname = new URL(request.url, "http://localhost").pathname;

    if (pathname === "/renderer.js") {
        fileName = "renderer.js";
    } else if (pathname !== "/" && pathname !== "/index.html") {
        response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
        response.end("Not found");
        return;
    }

    const filePath = path.join(__dirname, "helper-htmls", fileName);

    fs.readFile(filePath, function (error, file) {
        if (error) {
            response.writeHead(404);
            response.end("File not found");
            return;
        }

        const fileType = fileName.endsWith(".js")
            ? "text/javascript"
            : "text/html";

        response.writeHead(200, { "Content-Type": fileType + "; charset=utf-8" });
        response.end(file);
    });
}

// A serverless platform owns the HTTP server. Only open a listening socket when
// this file is executed directly for local development.
if (require.main === module) {
    http.createServer(handler).listen(port, function () {
        console.log("Open http://localhost:" + port);
    });
}

module.exports = handler;
