const express = require('express');
const client = require('prom-client');

const app = express();
const port = process.env.PORT || 3000;

// Create a Registry to register metrics
const register = new client.Registry();

// Add default system metrics (CPU, Memory usage, etc.)
client.collectDefaultMetrics({ register });

// Create custom metrics
const httpRequestsTotal = new client.Counter({
  name: 'http_requests_total',
  help: 'Total number of HTTP requests completed',
  labelNames: ['method', 'route', 'status_code'],
});

const httpRequestDurationSeconds = new client.Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route', 'status_code'],
  buckets: [0.1, 0.3, 0.5, 0.7, 1, 2, 5] // buckets for response time
});

// Register custom metrics
register.registerMetric(httpRequestsTotal);
register.registerMetric(httpRequestDurationSeconds);

// Middleware to record request metrics
app.use((req, res, next) => {
  const start = process.hrtime();
  
  res.on('finish', () => {
    const diff = process.hrtime(start);
    const duration = diff[0] + diff[1] / 1e9;
    const route = req.route ? req.route.path : req.path;
    
    // Increment counter & observe duration
    httpRequestsTotal.labels(req.method, route, res.statusCode).inc();
    httpRequestDurationSeconds.labels(req.method, route, res.statusCode).observe(duration);
  });
  
  next();
});

// 1. Root route
app.get('/', (req, res) => {
  res.json({ message: 'Welcome to the Observability Instrumented API!', status: 'Healthy' });
});

// 2. Slow route (deliberate delay to test high latency alerts)
app.get('/slow', (req, res) => {
  const delay = Math.random() * 800 + 200; // Random delay between 200ms and 1000ms
  setTimeout(() => {
    res.json({ message: 'This was a simulated slow response', delay_ms: Math.round(delay) });
  }, delay);
});

// 3. Error route (deliberate 500 error to test error rate alerts)
app.get('/error', (req, res) => {
  res.status(500).json({ error: 'Internal Server Error', message: 'Simulated API failure' });
});

// 4. Metrics endpoint for Prometheus to scrape
app.get('/metrics', async (req, res) => {
  res.setHeader('Content-Type', register.contentType);
  res.send(await register.metrics());
});

app.listen(port, () => {
  console.log(`Node app listening at http://localhost:${port}`);
  console.log(`Metrics available at http://localhost:${port}/metrics`);
});
