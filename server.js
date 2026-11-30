const express = require('express');
const path = require('node:path');

const app = express();
const port = 3000;

app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/hello', (request, response) => {
  response.json({ message: 'Hello from the server' });
});

app.listen(port, () => {
  console.log(`Server listening on http://localhost:${port}`);
});
