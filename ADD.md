# Task: Remove Claude Co-Authored-By Attributions from Git History

## Objective
Strip all `Co-Authored-By:` lines (specifically Claude attributions) from the entire Git commit history—including merged commits—and force-push the cleaned history to `origin`.

## Prerequisites & Safety Rules
1. **Create a backup first:** Before rewriting history, create a local backup copy of the repository folder (e.g., `../repo-backup`) or ensure you are working inside a fresh clone.
2. **Coordinate if shared:** Rewriting commit hashes alters history. Only proceed if this is a solo repository or collaborators have been notified to re-clone.
3. **Disable branch protection temporarily:** If `main` has force-push restrictions enabled on GitHub, instruct the user to temporarily disable them in **Settings -> Branches** before Step 2.

---

## Step 1: Strip `Co-Authored-By` Lines from Commit History

1. Verify if `git-filter-repo` is installed. If not, install it:
   ```bash
   pip install git-filter-repo
   ```
2. Run `git-filter-repo` across all refs/commits to strip `Co-Authored-By` trailers (use `--force` if running inside an existing working clone rather than a brand-new clone, after confirming a backup exists):
   ```bash
   git filter-repo --force --commit-callback '
   original = commit.message
   commit.message = re.sub(
       rb"(?im)^[ \t]*Co-Authored-By:[^\r\n]*(?:\r?\n|$)",
       b"",
       original
   )
   if commit.message != original:
       commit.message = commit.message.rstrip(b"\r\n") + b"\n"
   '
   ```
3. Verify that zero `Co-Authored-By` lines remain in the commit history (expected output: empty):
   ```bash
   git log --all --format=%B | grep -i "Co-Authored-By"
   ```

---

## Step 2: Re-link Remote and Force-Push Cleaned History

`git-filter-repo` removes the `origin` remote automatically as a safety measure. Capture the repository's remote URL *before* running Step 1 (via `git remote get-url origin`), then re-add it and force-push:

```bash
git remote add origin <REPO_URL>
git push --force origin --all
git push --force origin --tags
```

*(Note: If the push is rejected due to protected branch rules or `GH006`, pause and ask the user to temporarily allow force-pushes on `main` in their GitHub repository settings.)*

---

## Step 3: Trigger GitHub Contributors Cache Refresh (User Action Required)

Because Step 3 requires modifying repository settings in the GitHub web UI, pause after Step 2 succeeds and instruct the user to perform these manual steps:

1. Open the repository on GitHub and navigate to **Settings -> General**.
2. Under **Default branch**, click the rename icon (pencil) and rename `main` to `main-temp`.
3. Wait **1–2 minutes** for GitHub to invalidate its Contributors sidebar cache.
4. Rename `main-temp` back to `main`.
5. Refresh the main repository page to confirm Claude no longer appears in the **Contributors** list.
