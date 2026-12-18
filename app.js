import express from 'express';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { errorHandler } from './middlewares/error-handler.js';
import { requestLogger } from './middlewares/logger.js';
import { notFoundHandler } from './middlewares/not-found.js';
import apiRouter from './routes/api.routes.js';
import calculatorRouter from './routes/calculator.routes.js';
import pagesRouter from './routes/pages.routes.js';
import roomsRouter from './routes/rooms.routes.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

const app = express();

app.set('view engine', 'ejs');
app.set('views', resolve(__dirname, 'views'));

// 1. Parsers and static assets
app.use(express.urlencoded({ extended: false }));
app.use(express.json());
app.use(express.static(resolve(__dirname, 'public')));

// 2. Request logger
app.use(requestLogger);

// 3. Application routers
app.use('/', pagesRouter);
app.use('/rooms', roomsRouter);
app.use('/calculator', calculatorRouter);
app.use('/api', apiRouter);

// 4. 404 Not Found handler
app.use(notFoundHandler);

// 5. Central error handler
app.use(errorHandler);

export default app;
export { app };
