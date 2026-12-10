<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Supabase 테이블 생성 및 액세스 규칙

이 사이트는 로그인 없이 누구나 조회하는 공개 사이트이므로, 앞으로 Supabase 테이블을 생성하거나 액세스할 때는 아래 사항을 항상 적용한다:

- 테이블을 만들 때는 항상 RLS(Row Level Security)를 켠다. RLS를 끄는 코드는 쓰지 않는다.
- `anon`과 `authenticated` 역할에는 `GRANT SELECT`만 부여한다.
- `INSERT`, `UPDATE`, `DELETE` 권한은 `anon`과 `authenticated`에게 주지 않는다.
- Policy는 "누구나 읽기 가능" 하나만 작성한다:
  ```sql
  create policy "public read" on <테이블명> for select to anon, authenticated using (true);
  ```
- 데이터 입력과 수정은 Supabase 대시보드나 CSV import로만 하며, 웹 코드에서는 하지 않는다.
- 웹 코드에서는 `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`(또는 `ANON_KEY`)만 사용하고, `SUPABASE_SERVICE_ROLE_KEY`는 쓰지 않는다.
- 로그인이나 인증 관련 코드(`auth`, middleware 세션 체크)는 만들지 않는다.
