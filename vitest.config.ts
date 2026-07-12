import { fileURLToPath } from "node:url";
import { loadEnv } from "vite";
import { defineConfig } from "vitest/config";

// テスト実行時は mode="test" なので .env.test（統合テスト用DB syukketu_test）を優先して読む。
// 純関数テスト（src/lib）はDBを使わないので DATABASE_URL があっても無害。
// 統合テスト（src/server）は本物の Prisma/Postgres に接続する（test-conventions §3: モックしない）。
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  return {
    resolve: {
      alias: {
        "@": fileURLToPath(new URL("./src", import.meta.url)),
      },
    },
    test: {
      env: {
        DATABASE_URL: env.DATABASE_URL,
      },
      // 統合テストは単一の syukketu_test DB を共有し、各テストで全削除→投入する。
      // ファイル並列だと互いのデータを消し合うため直列実行にする（規模が小さく速度影響も小さい）。
      fileParallelism: false,
    },
  };
});
