import { fileURLToPath } from 'node:url';
import { Application } from './framework/application.js';
import { bodyParser } from './framework/body-parser.js';
import { serveStatic } from './framework/static.js';
import bank from './projects/bank.js';
import theater from './projects/theater.js';
import lab from './projects/lab.js';
import museum from './projects/museum.js';

const app = new Application();
const PORT = process.env.PORT || 3000;

app.on('request', (req, res) => {
  const start = Date.now();
  res.on('finish', () => {
    console.log(`${new Date().toISOString()} ${req.method} ${req.url} → ${res.statusCode} (${Date.now() - start} мс)`);
  });
});
app.on('failure', (error) => console.error(error));

app.use(serveStatic(fileURLToPath(new URL('./public', import.meta.url))));
app.use(bodyParser());

app.use('/api/bank', bank);
app.use('/api/theater', theater);
app.use('/api/lab', lab);
app.use('/api/museum', museum);

app.listen(PORT, () => console.log(`Сервер: http://localhost:${PORT}`));
