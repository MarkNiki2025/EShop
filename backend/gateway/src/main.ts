import { fileURLToPath } from "node:url";
import { createApp, parseEnv } from "@eshop/shared/backend-infra";
import cookieParser from "cookie-parser";
import { envSchema } from "@/infra/config/env.js";
import { AppModule } from "./app.module.js";

const photosFolder = fileURLToPath(new URL("../photos", import.meta.url));

const env = parseEnv(envSchema, process.env);
const app = await createApp(AppModule.forRoot(env));
app.use(cookieParser());
app.enableCors({
  origin: [env.STOREFRONT_URL, env.CONSOLE_URL].map(
    (url) => new URL(url).origin,
  ),
  credentials: true,
});
app.useStaticAssets(photosFolder, {
  prefix: "/photos",
  index: false,
  redirect: false,
  maxAge: "1d",
});
await app.listen(env.PORT);
