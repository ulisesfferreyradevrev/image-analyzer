import express from 'express';
import { run } from './functions/operation_handler';

const app = express();
const port = process.env.PORT || 3000;

app.use(express.json());

app.post('/snapin_hook', async (req, res) => {
  try {
    console.log('Received request:', JSON.stringify(req.body, null, 2));
    const result = await run([req.body]);
    console.log('Response:', JSON.stringify(result, null, 2));
    res.json(result);
  } catch (error) {
    console.error('Error processing request:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.get('/health', (req, res) => {
  res.json({ status: 'OK', service: 'Account Creator Snap-in' });
});

app.listen(port, () => {
  console.log(`Account Creator Snap-in server running on port ${port}`);
});
