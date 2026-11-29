# Firebase Auth and membership setup

This repository contains an invite-only Firebase Email/Password gate for the dashboard. Email/Password is enabled in the existing `lungna-smart-farm` project, GitHub Pages domain authorization and the locked RTDB rules have already been configured in the Console, and the rules are mirrored by [`database.rules.json`](../database.rules.json). The dashboard has been deployed to GitHub Pages and Firebase Hosting. No account or membership record has been created by this task.

## Provision an invited member (manual owner action)

1. In Firebase Console, open **Authentication → Users → Add user** and create the invited user's email/password. Do not add a public signup form or put a password in this repository.
2. Copy the new account's UID from the Users table.
3. In **Realtime Database → Data**, create `members/{UID}` with exactly the required fields, for example:

   ```json
   {
     "active": true,
     "role": "owner"
   }
   ```

   Use `operator` or `viewer` for other invited users. The first owner account needs `owner` because there is deliberately no public/admin signup path. Update membership through the Firebase Console or a trusted admin environment; clients cannot write membership records.
4. After the dashboard code has been deployed through the separately authorized release process, sign in on the authorized GitHub Pages site. A missing/inactive membership or unknown role must fail closed. The dashboard watches the record during a session and signs out if `active` becomes false, the record is removed, or the role changes.

## Automated provisioning with Firebase Admin SDK

For a trusted administrator running locally, use [`firebase-admin-provisioning.md`](firebase-admin-provisioning.md) and `scripts/admin/provision-member.mjs`. The script creates the Auth account and writes `/members/{uid}` in sequence; it is not a public signup endpoint. Never deploy Admin SDK credentials to the dashboard or commit a service-account key.

## Role matrix

| Role | Dashboard telemetry | Relay/mode/schedule actions | System settings and MQTT connection | Local finance view/edit/export |
|---|---:|---:|---:|---:|
| `owner` | Yes | Yes, subject to the existing ESP heartbeat, safety, confirmation and ACK checks | Yes | Yes |
| `operator` | Yes | Yes, subject to the existing ESP heartbeat, safety, confirmation and ACK checks | No | No |
| `viewer` | Yes, read-only | No | No | No |

## Firebase rules and checks

The RTDB rules keep root reads/writes denied, allow an authenticated account to read only its own `/members/{uid}` record, and deny client writes for every member. Check the checked-in copy using:

```sh
python3 -m json.tool database.rules.json >/dev/null
node --test tests/auth-policy.test.cjs
```

The Console currently contains the approved equivalent rules. `firebase.json` and `.firebaserc` identify the existing project for future Firebase CLI work; they do not deploy anything automatically. **Do not run `firebase deploy` as part of this local implementation task.**

## Security limits — not a complete private system

Firebase protects the membership read, and the UI gate delays dashboard-script loading until authentication and membership are verified. This does not make a GitHub Pages repository private: static source, HTML and public assets remain directly downloadable. Finance data remains in that browser's `localStorage`, and role checks execute in user-controlled JavaScript. MQTT credentials and MQTT authorization also remain outside Firebase; a user able to reach the broker may bypass UI checks. Before claiming broker-enforced roles or private static files, migrate protected content to authenticated server-side delivery and enforce identity/permissions at EMQX/backend. That work is outside this no-deploy/no-billing implementation and needs an approved architecture and safe broker rollout plan.
