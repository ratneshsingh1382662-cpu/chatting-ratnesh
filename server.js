const http = require("http");
const fs = require("fs");
const path = require("path");

const root = __dirname;
const dataFile = path.join(root, "chat-data.json");
const port = process.env.PORT || 4173;
const host = process.env.HOST || "0.0.0.0";
const clients = new Set();
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml; charset=utf-8",
  ".zip": "application/zip",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/markdown; charset=utf-8"
};

const defaultChats = [
  {
    id: "general",
    name: "General Chat",
    phone: "Public room",
    status: "Anyone with the link can chat",
    color: "#0f7b7c",
    messages: [{ from: "received", text: "Welcome! Start chatting here.", at: "Now" }]
  }
];

function readState() {
  try {
    return JSON.parse(fs.readFileSync(dataFile, "utf8"));
  } catch {
    const state = { chats: defaultChats };
    writeState(state);
    return state;
  }
}

function writeState(state) {
  fs.writeFileSync(dataFile, JSON.stringify(state, null, 2));
}

function sendJson(response, status, data) {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  });
  response.end(JSON.stringify(data));
}

function readBody(request) {
  return new Promise((resolve, reject) => {
    let body = "";
    request.on("data", (chunk) => {
      body += chunk;
      if (body.length > 1_000_000) request.destroy();
    });
    request.on("end", () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (error) {
        reject(error);
      }
    });
  });
}

function broadcast() {
  const payload = `data: ${JSON.stringify(readState())}\n\n`;
  for (const client of clients) client.write(payload);
}

function safeStaticPath(urlPath) {
  const requestedPath = urlPath === "/" ? "/index.html" : urlPath;
  const filePath = path.normalize(path.join(root, requestedPath));
  return filePath.startsWith(root) ? filePath : null;
}

async function handleApi(request, response, urlPath) {
  if (request.method === "GET" && urlPath === "/api/state") {
    sendJson(response, 200, readState());
    return true;
  }

  if (request.method === "GET" && urlPath === "/api/events") {
    response.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive"
    });
    clients.add(response);
    response.write(`data: ${JSON.stringify(readState())}\n\n`);
    request.on("close", () => clients.delete(response));
    return true;
  }

  if (request.method === "POST" && urlPath === "/api/contacts") {
    const body = await readBody(request);
    const name = String(body.name || "").trim();
    const phone = String(body.phone || "").trim();
    if (!name || !phone) {
      sendJson(response, 400, { error: "Name and phone are required." });
      return true;
    }

    const state = readState();
    const chat = {
      id: `friend-${Date.now()}`,
      name,
      phone,
      status: "Saved contact",
      color: "#0f7b7c",
      messages: [{ from: "received", text: `Contact saved: ${phone}`, at: new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) }]
    };
    state.chats.unshift(chat);
    writeState(state);
    broadcast();
    sendJson(response, 201, chat);
    return true;
  }

  if (request.method === "POST" && urlPath === "/api/messages") {
    const body = await readBody(request);
    const chatId = String(body.chatId || "");
    const text = String(body.text || "").trim();
    if (!chatId || !text) {
      sendJson(response, 400, { error: "Chat and message are required." });
      return true;
    }

    const state = readState();
    const chat = state.chats.find((item) => item.id === chatId);
    if (!chat) {
      sendJson(response, 404, { error: "Chat not found." });
      return true;
    }

    chat.messages.push({
      from: "sent",
      text,
      at: new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
    });
    writeState(state);
    broadcast();
    sendJson(response, 201, chat);
    return true;
  }

  if (request.method === "POST" && urlPath === "/api/clear") {
    const body = await readBody(request);
    const state = readState();
    const chat = state.chats.find((item) => item.id === body.chatId);
    if (chat) chat.messages = [];
    writeState(state);
    broadcast();
    sendJson(response, 200, state);
    return true;
  }

  return false;
}

http
  .createServer(async (request, response) => {
    const urlPath = decodeURIComponent(request.url.split("?")[0]);

    try {
      if (urlPath.startsWith("/api/") && (await handleApi(request, response, urlPath))) return;
    } catch {
      sendJson(response, 500, { error: "Server error." });
      return;
    }

    const filePath = safeStaticPath(urlPath);
    if (!filePath) {
      response.writeHead(403);
      response.end("Forbidden");
      return;
    }

    fs.readFile(filePath, (error, data) => {
      if (error) {
        response.writeHead(404);
        response.end("Not found");
        return;
      }

      response.writeHead(200, {
        "Content-Type": types[path.extname(filePath)] || "application/octet-stream"
      });
      response.end(data);
    });
  })
  .listen(port, host, () => {
    console.log(`Chatting App is running on port ${port}`);
  });
