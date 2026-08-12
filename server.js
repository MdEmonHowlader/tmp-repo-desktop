const http = require("http");
const fs = require("fs");
const path = require("path");

const port = process.env.PORT || 3000;

const server = http.createServer(function (request, response) {
    let fileName = "compressor.html";

    if (request.url === "/renderer.js") {
        fileName = "renderer.js";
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

        response.writeHead(200, { "Content-Type": fileType });
        response.end(file);
    });
});

server.listen(port, function () {
    console.log("Open http://localhost:" + port);
});
