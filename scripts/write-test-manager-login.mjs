import { writeFile, mkdir } from "node:fs/promises";

const outPath = process.env.TEST_MANAGER_LOGIN_FILE ?? "/cursor/stores/self/test-manager-login.txt";

const body = `Hakuraa Huraa test manager (preview seed)
Spa: Cinnamon Hakuraa Huraa Maldives
Portal: /portal/login

Username: hakuraa.huraa
Initial password: Trent-Preview-Hakuraa-9

First login: you must set a new password, then save the one-time recovery codes.
`;

await mkdir(outPath.replace(/\/[^/]+$/, ""), { recursive: true });
await writeFile(outPath, body, "utf8");
console.log(`Wrote ${outPath}`);