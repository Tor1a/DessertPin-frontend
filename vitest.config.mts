import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

// tsconfig의 '@/' 경로를 테스트에서도 푼다. 화면 컴포넌트를 불러오는 테스트에 필요하다.
export default defineConfig({
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
});
