# OmniViz — Git Branching & Release Strategy

## Branch Model (Git Flow — Simplified)

```
main (production)          ← Only stable, tested releases live here
  │
  ├── release/v0.1.0       ← Pre-release testing branch (frozen features)
  │
  └── develop              ← Integration branch — all features merge here first
        │
        ├── feature/auth-system
        ├── feature/viz-engines
        ├── feature/ai-engine
        ├── feature/quiz-generator
        ├── fix/login-crash
        └── ...
```

## Branch Descriptions

| Branch | Purpose | Who Merges Into It | Deployed Where |
|---|---|---|---|
| `main` | **Production-stable** code only. Every commit here is a release. | Only from `release/*` branches after testing passes | GitHub Releases → `.exe` users download |
| `develop` | **Integration** branch. All feature work merges here. May have bugs — that's OK. | From `feature/*` and `fix/*` branches via Pull Request | Internal dev testing |
| `feature/<name>` | **Single feature** development. Created from `develop`, merged back into `develop`. | Developer working on the feature | Local only |
| `fix/<name>` | **Bug fix** branch. Same as feature but for fixes. | Developer fixing the bug | Local only |
| `release/v<X.Y.Z>` | **Release candidate** freeze. No new features — only bug fixes and testing. | From `develop` when features are complete | Beta testers / faculty pilot |

## How A Feature Goes From Code → Users' Hands

```mermaid
flowchart LR
    A["1. Create\nfeature/xyz\nfrom develop"] --> B["2. Build & test\nthe feature"]
    B --> C["3. Merge into\ndevelop"]
    C --> D["4. When ready:\ncreate\nrelease/v0.1.0\nfrom develop"]
    D --> E["5. QA testing\non release branch\n(fix bugs here)"]
    E --> F["6. Merge into\nmain\n+ tag v0.1.0"]
    F --> G["7. GitHub Release\n→ signed .exe\n→ OTA updater\npushes to users"]
```

### Step-by-Step Example

1. **You build the auth system:**
   ```bash
   git checkout develop
   git checkout -b feature/auth-system
   # ... write code, commit often ...
   git checkout develop
   git merge feature/auth-system
   git branch -d feature/auth-system
   ```

2. **Multiple features are done on `develop`. Time to release:**
   ```bash
   git checkout develop
   git checkout -b release/v0.1.0
   # Test everything. Fix any bugs found directly on this branch.
   # NO new features added here — only fixes.
   ```

3. **Testing passes. Ship it:**
   ```bash
   git checkout main
   git merge release/v0.1.0
   git tag -a v0.1.0 -m "Phase 0A: Foundation release"
   git push origin main --tags
   # This triggers GitHub Release → .exe build → OTA update
   
   # Also merge fixes back to develop
   git checkout develop
   git merge release/v0.1.0
   git branch -d release/v0.1.0
   ```

## What Prevents Breaking Users?

### 1. Feature Isolation
Every feature is built on its own branch. If it breaks, it **only breaks that branch** — `develop` and `main` are untouched until you explicitly merge.

### 2. Release Branch = Freeze + Test
Before anything reaches `main`, it sits in a `release/v*` branch where:
- You run the **full 16-point test matrix** (from Task 48 in the task list)
- Faculty/beta testers can try the release candidate `.exe`
- Only bug fixes go in — no new features that could introduce regressions

### 3. Signed OTA Updates (Tauri)
Tauri's `tauri-plugin-updater` checks a `latest.json` on GitHub Releases:
- Each release is **signed with Ed25519 keys** — users can't get tampered binaries
- Users see a **non-intrusive banner**: "Update Available — Restart to Apply"
- **Admin can pin versions** on lab machines (defer updates until manually approved)
- If a release is bad, you simply remove it from GitHub Releases or push a hotfix `v0.1.1`

### 4. Rollback Safety
Since OmniViz is offline-first with SQLite:
- **Database migrations are forward-only** with version tracking (`schema_version` table)
- **SQLite auto-backup** before any schema migration (can restore if needed)
- **Admin panel has 1-click backup/restore** so lab admins can snapshot before updates

### 5. Hotfix Path (Emergency)
If a critical bug reaches production:
```bash
git checkout main
git checkout -b fix/critical-login-crash
# ... fix the bug ...
git checkout main
git merge fix/critical-login-crash
git tag -a v0.1.1 -m "Hotfix: login crash"
git push origin main --tags
# Hotfix merges back to develop too
git checkout develop
git merge fix/critical-login-crash
```

## Version Numbering

| Version | Meaning |
|---|---|
| `v0.1.0` | Phase 0A complete (Foundation) |
| `v0.2.0` | Phase 0B complete (Learning Loop) |
| `v0.3.0` | Phase 0C complete (AI Engine) |
| `v0.4.0` | Phase 0D complete (Content & Polish) — **First public prototype** |
| `v0.4.1` | Bug fix on v0.4.0 |
| `v1.0.0` | Phase 1 (P1) complete — Classroom-ready release |

## Branch Protection Rules (When You Push to GitHub)

| Rule | On Branch | Purpose |
|---|---|---|
| Require PR review | `main`, `develop` | No direct pushes — changes go through review |
| Require status checks pass | `main` | CI builds must pass before merge |
| No force push | `main` | Prevent history rewriting on production |
