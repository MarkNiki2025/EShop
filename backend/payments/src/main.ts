import { createApp, parseEnv } from "@eshop/shared/backend-infra";
import { envSchema } from "@/infra/config/env.js";
import { AppModule } from "./app.module.js";

const env = parseEnv(envSchema, process.env);
const app = await createApp(AppModule.forRoot(env), { rawBody: true });
await app.listen(env.PORT);
