import { createApp, parseEnv } from "@eshop/shared/backend-infra";
import { envSchema } from "@/infra/config/env.js";
import { AppModule } from "./app.module.js";

const env = parseEnv(envSchema, process.env);
const app = await createApp(AppModule.forRoot(env));
app.enableCors({
  origin: new URL(env.STOREFRONT_URL).origin,
  credentials: true,
});
await app.listen(env.PORT);
