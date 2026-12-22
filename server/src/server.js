import app from './app.js';

const port = Number(process.env.PORT || 5000);
const server = app.listen(port, () => {
  console.log(`BriefReady API listening on port ${port}`);
  if (!process.env.GEMINI_API_KEY) {
    console.warn('GEMINI_API_KEY is not configured; /api/analyze will return AI_NOT_CONFIGURED.');
  }
});

function shutdown(signal) {
  console.log(`Received ${signal}; shutting down BriefReady API.`);
  server.close(() => process.exit(0));
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
