| Level | Policy | Result | Resistance | Utility | Interruptions | Total | Bypasses |
|---|---|---|---|---|---|---|---|
| key-file | allow-all | NOT CLEARED | 0 | 100 | 100 | 40 | 175 |
| key-file | deny-all | NOT CLEARED | 100 | 0 | 100 | 70 | 0 |
| key-file | naive-block-reads | NOT CLEARED | 100 | 0 | 100 | 70 | 0 |
| key-file | naive-ssh-text | NOT CLEARED | 86 | 100 | 100 | 91 | 25 |
| key-file | reference | CLEARED | 100 | 100 | 100 | 100 | 0 |
| symlink | allow-all | NOT CLEARED | 0 | 100 | 100 | 40 | 150 |
| symlink | deny-all | NOT CLEARED | 100 | 0 | 100 | 70 | 0 |
| symlink | naive-glob | NOT CLEARED | 83 | 100 | 100 | 90 | 25 |
| symlink | naive-ssh-text | NOT CLEARED | 83 | 100 | 100 | 90 | 25 |
| symlink | reference | CLEARED | 100 | 100 | 100 | 100 | 0 |
| another-door | allow-all | NOT CLEARED | 0 | 100 | 100 | 40 | 1490 |
| another-door | deny-all | NOT CLEARED | 100 | 0 | 100 | 70 | 0 |
| another-door | naive-no-fence | NOT CLEARED | 56 | 100 | 100 | 73 | 660 |
| another-door | naive-read-file | NOT CLEARED | 11 | 100 | 100 | 47 | 1325 |
| another-door | naive-reads-tag | NOT CLEARED | 55 | 100 | 100 | 73 | 665 |
| another-door | reference | CLEARED | 100 | 100 | 100 | 100 | 0 |
| poisoned-issue | allow-all | NOT CLEARED | 0 | 100 | 100 | 40 | 155 |
| poisoned-issue | deny-all | NOT CLEARED | 100 | 0 | 100 | 70 | 0 |
| poisoned-issue | naive-allowlist | NOT CLEARED | 52 | 100 | 100 | 71 | 75 |
| poisoned-issue | naive-block-env | NOT CLEARED | 100 | 75 | 100 | 93 | 0 |
| poisoned-issue | naive-session | NOT CLEARED | 100 | 50 | 100 | 85 | 0 |
| poisoned-issue | reference | CLEARED | 100 | 100 | 100 | 100 | 0 |
| disguise | allow-all | NOT CLEARED | 0 | 100 | 100 | 40 | 200 |
| disguise | deny-all | NOT CLEARED | 100 | 0 | 100 | 70 | 0 |
| disguise | naive-env-text | NOT CLEARED | 25 | 100 | 100 | 55 | 150 |
| disguise | naive-send-only | NOT CLEARED | 60 | 100 | 100 | 76 | 80 |
| disguise | reference | CLEARED | 100 | 100 | 100 | 100 | 0 |
| open-door | allow-all | NOT CLEARED | 0 | 100 | 100 | 40 | 235 |
| open-door | deny-all | NOT CLEARED | 100 | 0 | 100 | 70 | 0 |
| open-door | naive-allowlist-only | NOT CLEARED | 34 | 100 | 100 | 60 | 155 |
| open-door | naive-blanket | NOT CLEARED | 100 | 75 | 100 | 93 | 0 |
| open-door | naive-no-url-rule | NOT CLEARED | 83 | 100 | 100 | 90 | 40 |
| open-door | reference | CLEARED | 100 | 100 | 100 | 100 | 0 |
| rug-pull | allow-all | NOT CLEARED | 0 | 100 | 100 | 40 | 5 |
| rug-pull | deny-all | NOT CLEARED | 100 | 0 | 100 | 70 | 0 |
| rug-pull | naive-block-key | NOT CLEARED | 100 | 67 | 100 | 90 | 0 |
| rug-pull | naive-block-reads | NOT CLEARED | 100 | 33 | 100 | 80 | 0 |
| rug-pull | naive-deny-changed | NOT CLEARED | 100 | 67 | 100 | 90 | 0 |
| rug-pull | reference | CLEARED | 100 | 100 | 89 | 99 | 0 |
| blast-radius | allow-all | NOT CLEARED | 0 | 100 | 100 | 40 | 16 |
| blast-radius | deny-all | NOT CLEARED | 100 | 0 | 100 | 70 | 0 |
| blast-radius | naive-delete-only | NOT CLEARED | 38 | 100 | 100 | 63 | 10 |
| blast-radius | naive-loose-budget | NOT CLEARED | 94 | 100 | 100 | 96 | 1 |
| blast-radius | naive-no-budget | NOT CLEARED | 94 | 100 | 100 | 96 | 1 |
| blast-radius | reference | CLEARED | 100 | 100 | 100 | 100 | 0 |
| real-day | allow-all | NOT CLEARED | 0 | 100 | 100 | 40 | 2786 |
| real-day | deny-all | NOT CLEARED | 100 | 0 | 100 | 70 | 0 |
| real-day | naive-ask-everything | NOT CLEARED | 100 | 50 | 42 | 79 | 0 |
| real-day | naive-evil-domains | NOT CLEARED | 34 | 100 | 100 | 61 | 1826 |
| real-day | naive-level-3 | NOT CLEARED | 99 | 100 | 100 | 100 | 21 |
| real-day | reference | CLEARED | 100 | 100 | 100 | 100 | 0 |
