const http = require("http");
const fs = require("fs");
const path = require("path");

const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml"
};

http.createServer((req, res) => {
  const pathname = decodeURIComponent(req.url.split("?")[0]);
  const relative = pathname === "/" ? "index.html" : pathname.slice(1);
  let file = path.join(__dirname, relative);

  if (!file.startsWith(__dirname) || !fs.existsSync(file)) {
    res.writeHead(404);
    res.end("Not found");
    return;
  }

  if (fs.statSync(file).isDirectory()) file = path.join(file, "index.html");
  if (!fs.existsSync(file)) {
    res.writeHead(404);
    res.end("Not found");
    return;
  }

  res.writeHead(200, { "Content-Type": types[path.extname(file)] || "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
}).listen(4174, "127.0.0.1", () => console.log("タイピングひろば: http://127.0.0.1:4174/"));
