const http = require('http');
const app = require('./app');
const env = require('./config/env');
const { connectDB, disconnectDB } = require('./config/db');
const { initSocketServer, closeSocketServer } = require('./socket/socketManager');

async function startServer() {
  try {
    await connectDB();

    const httpServer = http.createServer(app);
    initSocketServer(httpServer);

    httpServer.listen(env.port, () => {
      console.log('====================================================');
      console.log(' AutoCare – Smart Notifications Centre API Started');
      console.log(` Environment : ${env.nodeEnv}`);
      console.log(` HTTP Server : http://localhost:${env.port}`);
      console.log(` Socket.IO   : Enabled (JWT authenticated rooms)`);
      console.log(` Email Mode  : ${env.isSmtpConfigured ? 'SMTP Live' : 'Simulated (dev adapter)'}`);
      console.log(` Push Mode   : ${env.isVapidConfigured ? 'Web Push VAPID Live' : 'Simulated (dev adapter)'}`);
      console.log('====================================================');
    });

    const shutdown = async (signal) => {
      console.log(`\n[Server] Received ${signal}. Shutting down gracefully...`);
      closeSocketServer();
      httpServer.close(async () => {
        await disconnectDB();
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (err) {
    console.error('[Server] Fatal startup error:', err.message);
    process.exit(1);
  }
}

startServer();
