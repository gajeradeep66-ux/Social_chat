import express from "express";
import cookieParser from "cookie-parser";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import cors from "cors";

import authRoutes from "./routes/auth.js";
import messageRoutes from "./routes/message.js";
import followReq from "./routes/followRoutes.js";
import { connectDB } from "./lib/db.js";
import { ENV } from "./lib/env.js";
import { app, server } from './lib/socket.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = ENV.PORT || 9056;

app.set("trust proxy", 1);
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));
const allowedOrigins = [
    ENV.CLIENT_URL,
    "https://social-chat-frontend.onrender.com",
    "http://localhost:5173",
    "http://localhost:3000"
].filter(Boolean);

app.use(cors({
    origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin) || origin.endsWith('.vercel.app')) {
            callback(null, origin || true);
        } else {
            callback(null, origin);
        }
    },
    credentials: true
}));
app.use(cookieParser());

// Health & Keep-Alive Ping Endpoints
app.get("/ping", (req, res) => {
    res.status(200).json({ status: "ok", timestamp: new Date().toISOString() });
});
app.get("/health", (req, res) => {
    res.status(200).json({ status: "healthy", uptime: process.uptime() });
});
app.get("/api/ping", (req, res) => {
    res.status(200).json({ status: "ok", timestamp: new Date().toISOString() });
});
app.get("/api/health", (req, res) => {
    res.status(200).json({ status: "healthy", uptime: process.uptime() });
});

app.use("/api", async (req, res, next) => {
    try {
        await connectDB();
        next();
    } catch (error) {
        res.status(503).json({ message: "Database connection unavailable", error: error.message });
    }
});

app.use("/api/auth", authRoutes);
app.use("/api/messages", messageRoutes);
app.use("/api/follow", followReq);
app.use("/api/follow-requests", followReq);

// Catch-all 404 handler for unknown API routes
app.use("/api", (req, res) => {
    res.status(404).json({ message: "API endpoint not found" });
});

// Serve frontend in production (if bundled together) or return status
const distPath = path.join(__dirname, "../frontend/dist");
if (!process.env.VERCEL && (ENV.NODE_ENV === "production" || process.env.NODE_ENV === "production") && fs.existsSync(distPath)) {
    app.use(express.static(distPath));

    app.use((req, res) => {
        res.sendFile(path.join(distPath, "index.html"));
    });
} else {
    app.get("/", (req, res) => {
        res.status(200).json({
            status: "online",
            service: "Social Chat Backend API",
            timestamp: new Date().toISOString()
        });
    });
}

if (!process.env.VERCEL) {
    server.listen(PORT, () => {
        console.log("Server running on port: " + PORT);
        connectDB();

        // Self keep-alive ping to prevent Render free-tier spin down
        const BACKEND_URL = "https://social-chat-backend-2.onrender.com/ping";
        const FRONTEND_URL = "https://social-chat-frontend.onrender.com";
        const PING_INTERVAL = 5 * 60 * 1000; // 5 minutes

        setInterval(async () => {
            try {
                const res = await fetch(BACKEND_URL);
                console.log(`[Keep-Alive] Backend ping status: ${res.status}`);
            } catch (err) {
                console.error("[Keep-Alive] Backend ping error:", err.message);
            }

            try {
                const res = await fetch(FRONTEND_URL);
                console.log(`[Keep-Alive] Frontend ping status: ${res.status}`);
            } catch (err) {
                console.error("[Keep-Alive] Frontend ping error:", err.message);
            }
        }, PING_INTERVAL);
    });
}

export default app;