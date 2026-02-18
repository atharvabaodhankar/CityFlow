#!/usr/bin/env python3
"""
Manual Git Commit Date Rewriter
Most reliable method - creates new commits with new dates
"""

import subprocess
import random
import sys
import os
from datetime import datetime, timedelta

# Pattern: 2, 3, 2, 3, 2, 3... commits per day starting Feb 18, 2026
def generate_dates_for_commits(total_commits, start_date_str="2026-02-18"):
    """Generate dates with alternating 2-3 commit pattern"""
    dates = []
    pattern = [2, 3]  # Alternating pattern
    
    start_date = datetime.strptime(start_date_str, "%Y-%m-%d")
    current_date = start_date
    pattern_index = 0
    commits_assigned = 0
    
    while commits_assigned < total_commits:
        commits_for_day = pattern[pattern_index % len(pattern)]
        
        # Don't exceed total
        if commits_assigned + commits_for_day > total_commits:
            commits_for_day = total_commits - commits_assigned
        
        for _ in range(commits_for_day):
            h, m, s = random.randint(9, 18), random.randint(0, 59), random.randint(0, 59)
            dates.append(f"{current_date.strftime('%Y-%m-%d')} {h:02d}:{m:02d}:{s:02d}")
            commits_assigned += 1
        
        current_date += timedelta(days=1)
        pattern_index += 1
    
    return dates

def run_command(cmd):
    """Run command and return output"""
    result = subprocess.run(cmd, shell=True, capture_output=True, text=True, encoding='utf-8', errors='ignore')
    return result.stdout.strip(), result.stderr.strip(), result.returncode

def main():
    print("=== Manual Git Date Rewriter ===\n")
    
    # Verify git repo
    _, _, code = run_command("git rev-parse --git-dir")
    if code != 0:
        print("Error: Not a git repository")
        sys.exit(1)
    
    # Get info
    current_branch, _, _ = run_command("git rev-parse --abbrev-ref HEAD")
    commit_count_str, _, _ = run_command("git rev-list --count HEAD")
    commit_count = int(commit_count_str)
    
    print(f"Branch: {current_branch}")
    print(f"Commits: {commit_count}\n")
    
    # Create backup
    backup = f"backup-{datetime.now().strftime('%Y%m%d-%H%M%S')}"
    print(f"Creating backup: {backup}")
    run_command(f"git branch {backup}")
    print("✓ Backup created\n")
    
    # Generate dates with 2-3 pattern
    commit_dates = generate_dates_for_commits(commit_count)
    
    print("Distribution preview:")
    date_counts = {}
    for dt in commit_dates:
        date_only = dt.split()[0]
        date_counts[date_only] = date_counts.get(date_only, 0) + 1
    
    for date, count in sorted(date_counts.items())[:10]:
        print(f"  {date}: {count} commits")
    if len(date_counts) > 10:
        print(f"  ... and {len(date_counts) - 10} more days")
    print()
    
    # Confirm
    print("⚠ This will rewrite history!")
    confirm = input("Continue? (yes/no): ")
    if confirm.lower() != "yes":
        print("Aborted")
        sys.exit(0)
    
    print("\nCollecting commit information...")
    
    # Get all commits (newest to oldest)
    commits_raw, _, _ = run_command('git log --format="%H|||%an|||%ae|||%s"')
    
    if not commits_raw:
        print("Error: Could not read commits")
        sys.exit(1)
    
    commits = []
    for line in commits_raw.split('\n'):
        if '|||' in line:
            parts = line.split('|||')
            if len(parts) >= 4:
                commits.append({
                    'hash': parts[0],
                    'author': parts[1],
                    'email': parts[2],
                    'message': '|||'.join(parts[3:])
                })
    
    # Reverse to get oldest first
    commits.reverse()
    
    print(f"Found {len(commits)} commits")
    
    # Get root commit
    root_hash, _, _ = run_command("git rev-list --max-parents=0 HEAD")
    print(f"\nStarting rewrite from root: {root_hash[:8]}...\n")
    
    # Create orphan branch
    temp_branch = f"temp-rewrite-{datetime.now().strftime('%H%M%S')}"
    run_command(f"git checkout --orphan {temp_branch}")
    
    # Process each commit
    for i, commit_info in enumerate(commits):
        new_date = commit_dates[i] if i < len(commit_dates) else commit_dates[-1]
        
        print(f"[{i+1}/{len(commits)}] {commit_info['hash'][:8]} -> {new_date}")
        
        # Checkout files from original commit
        run_command(f"git checkout {commit_info['hash']} -- .")
        
        # Stage all changes
        run_command("git add -A")
        
        # Set environment variables
        env = os.environ.copy()
        env['GIT_AUTHOR_NAME'] = commit_info['author']
        env['GIT_AUTHOR_EMAIL'] = commit_info['email']
        env['GIT_AUTHOR_DATE'] = new_date
        env['GIT_COMMITTER_NAME'] = commit_info['author']
        env['GIT_COMMITTER_EMAIL'] = commit_info['email']
        env['GIT_COMMITTER_DATE'] = new_date
        
        # Commit with original message
        message = commit_info['message'].replace('"', '\\"')
        commit_cmd = f'git commit -m "{message}"'
        
        subprocess.run(commit_cmd, shell=True, env=env, capture_output=True)
    
    print("\n✓ Rewrite complete!\n")
    
    # Switch back to original branch
    print(f"Updating {current_branch}...")
    run_command(f"git branch -f {current_branch} {temp_branch}")
    run_command(f"git checkout {current_branch}")
    run_command(f"git branch -D {temp_branch}")
    
    # Show results
    print("\nNew commit dates (last 15):")
    output, _, _ = run_command('git log --pretty=format:"%h %ad" --date=short -15')
    print(output)
    
    print("\n\n=== Success! ===")
    print(f"Backup: {backup}")
    print(f"\nTo push: git push --force origin {current_branch}")
    print(f"To restore: git reset --hard {backup}\n")

if __name__ == "__main__":
    main()
