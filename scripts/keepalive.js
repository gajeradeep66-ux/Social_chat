/**
 * Keep-Alive Pinger for Render Services
 * Automatically pings backend and frontend every 5 minutes to prevent sleep.
 */

const BACKEND_URL = "https://social-chat-backend-2.onrender.com/ping";
const FRONTEND_URL = "https://social-chat-frontend.onrender.com";
const INTERVAL_MS = 5 * 60 * 1000; // 5 minutes

async function ping(url, label) {
    const timestamp = new Date().toLocaleTimeString();
    try {
        const start = Date.now();
        const res = await fetch(url, { headers: { "User-Agent": "RenderKeepAlive/1.0" } });
        const duration = Date.now() - start;
        console.log(`[${timestamp}] [OK] ${label} -> HTTP ${res.status} (${duration}ms)`);
    } catch (err) {
        console.error(`[${timestamp}] [ERR] ${label} -> ${err.message}`);
    }
}

async function run() {
    console.log("Starting Social Chat Keep-Alive Service (Every 5 minutes)...");
    console.log(`Backend:  ${BACKEND_URL}`);
    console.log(`Frontend: ${FRONTEND_URL}\n`);

    const cycle = async () => {
        await ping(BACKEND_URL, "Backend ");
        await ping(FRONTEND_URL, "Frontend");
    };

    await cycle();
    setInterval(cycle, INTERVAL_MS);
}

run();
