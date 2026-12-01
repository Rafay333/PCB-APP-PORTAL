import app from './app';
import { env } from './config/env';
import { prisma } from './config/prisma';

function connectDatabase(): void {
  prisma
    .$connect()
    .then(() => {
      console.log('database connected');
    })
    .catch((err) => {
      console.error('database connect failed, retry in 10s', err);
      setTimeout(connectDatabase, 10_000);
    });
}

const server = app.listen(env.PORT, '0.0.0.0', () => {
  console.log(`PCB Smart Employee API listening on http://0.0.0.0:${env.PORT}`);
});

server.on('error', (err) => {
  console.error('Failed to listen', err);
  process.exit(1);
});

connectDatabase();
