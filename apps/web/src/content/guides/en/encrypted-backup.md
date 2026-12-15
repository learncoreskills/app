---
title: "Encrypted backup to your GitHub account"
summary: "An optional way to keep an encrypted copy of your children's progress in your own GitHub account, and to restore it on a new device. What you need, and what to keep safe."
lang: en
slug: encrypted-backup
category: family
order: 7
---
## What it does

The Parent Area has a Backup page. It encrypts all your children's profiles and results in your browser, then stores the encrypted text as a private gist in your own GitHub account. We never receive it. It is optional: nothing is sent unless you press the button.

## Create a token

You need a free GitHub account. In GitHub, open Settings, then Developer settings, then Personal access tokens, then Tokens (classic), and generate a new classic token.

- Tick **only** the `gist` scope. Nothing else is needed.
- Choose a short expiry, for example 30 days. You can make a new token whenever you back up.
- Copy the token once and paste it into the Backup page. The site keeps it in memory only, so it is forgotten when you close the page.

## Choose a passphrase

The passphrase is what encrypts your data. Pick one that is long and that you will remember. **If you lose it, the backup cannot be recovered**, by you or by us. Write it down somewhere safe.

## Back up

Enter the token and the passphrase twice, then press the backup button. Backing up again updates the same gist.

Be aware that GitHub keeps the earlier revisions of a gist. An older revision stays encrypted with the passphrase you used at that time, so changing your passphrase does not re-protect old copies. You can delete the gist from your GitHub account if you want it gone.

## Restore on a new device

Open the Backup page on the new device, paste a token with the `gist` scope, enter your passphrase and press restore. Your children's profiles and results come back. If a profile already exists there, the site asks what to do before changing anything.

## What is and is not protected

The contents (nicknames, results) are unreadable without the passphrase. GitHub can still see that a gist exists, when it changed and roughly how large it is.

**Related:** [Saving and moving progress](/en/docs/saving-and-moving-progress) · [Privacy at home](/en/docs/privacy-at-home)
