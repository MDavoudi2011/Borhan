import { startMockServer } from "./server";
import { MOCK_SUPABASE_PORT } from "../fixtures/data";

startMockServer(MOCK_SUPABASE_PORT).catch((err) => {
  console.error("[mock-supabase] failed to start:", err);
  process.exit(1);
});
