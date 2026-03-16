# TikTok Rebrand Progress

## Completed
- [ ] Create TODO.md ✅

## Step 1: File/Directory Renames ✅ (partial)\n- [✅] Rename .manus/ → .tiktok/\n- [✅] Rename client/public/__manus__/ → __tiktok__/\n- [✅] Rename client/src/components/ManusDialog.tsx → TiktokDialog.tsx\n- [ ] Rename server/_core/types/manusTypes.ts → tiktokTypes.ts (if needed)

## Step 2: Update Config Files ✅\n- [✅] package.json: Remove/comment vite-plugin-manus-runtime\n- [✅] vite.config.ts: Update paths, plugins, hosts

## Step 3: Update Debug Script
- [ ] client/public/__tiktok__/debug-collector.js: Replace strings

## Step 4: Update Components
- [ ] TiktokDialog.tsx: Rename component/texts

## Step 5: Update Tests & Types
- [ ] server/auth.logout.test.ts: loginMethod
- [ ] Update imports to TiktokDialog/manusTypes

## Step 6: Other Code Files
- [ ] useAuth.ts, dataApi.ts, llm.ts, sdk.ts

## Step 7: Install & Test
- [ ] pnpm install
- [ ] pnpm dev
- [ ] Verify no errors

**Next:** Manual fixes if needed, continue project features (video upload, feeds, etc.).
