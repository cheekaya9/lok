import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Store active SSE clients indexed by sessionId
  const sessionClients = new Map<string, any[]>();

  // REST API first
  app.post("/api/qr-session/scan", (req, res) => {
    const { session, code } = req.body;
    if (!session || !code) {
      return res.status(400).json({ error: "Missing session or code" });
    }

    const listeners = sessionClients.get(session) || [];
    if (listeners.length === 0) {
      return res.status(404).json({ error: "No companion listeners for this session" });
    }

    // Broadcast scan to all listening desktop instances
    listeners.forEach((clientRes) => {
      clientRes.write(`data: ${JSON.stringify({ code })}\n\n`);
    });

    res.json({ success: true, listenersCount: listeners.length });
  });

  // Keep-alive or EventSource stream for the desktop app
  app.get("/api/qr-session/stream", (req, res) => {
    const session = req.query.session as string;
    if (!session) {
      return res.status(400).send("Session required");
    }

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders?.(); // Support Express 5 or compression middleware if present

    // Register listener
    if (!sessionClients.has(session)) {
      sessionClients.set(session, []);
    }
    sessionClients.get(session)!.push(res);

    // Keep alive interval
    const keepAlive = setInterval(() => {
      res.write(": keepalive\n\n");
    }, 30000);

    req.on("close", () => {
      clearInterval(keepAlive);
      const listeners = sessionClients.get(session) || [];
      const updated = listeners.filter((client) => client !== res);
      if (updated.length === 0) {
        sessionClients.delete(session);
      } else {
        sessionClients.set(session, updated);
      }
    });
  });

  // Health check
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // Get active session status
  app.get("/api/qr-session/status", (req, res) => {
    const session = req.query.session as string;
    const connected = session ? (sessionClients.get(session)?.length || 0) > 0 : false;
    res.json({ connected });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
