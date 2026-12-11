import 'dotenv/config';
import { parseEnv } from './config/env.js';
import { createApp } from './app.js';

const env = parseEnv(process.env);
const app = createApp({ env });

app.listen(env.PORT, () => {
  console.log(`Server listening on port ${env.PORT}`);
});
