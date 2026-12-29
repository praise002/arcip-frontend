---
doc: checklist
---

# Build Checklist

Progress tracker read and updated by the `implement` and `verify` skills. Specs hold requirements and
acceptance criteria; `FRONTEND_PLAN.md` holds decisions.

| Spec | Approval |
|---|---|
| F0 Scaffold | approved 2026-12-25 |
| F1 Sign-in and sessions | approved 2026-12-25 |

Slice fields: **Covers** (requirements), **Proves** (acceptance criteria), **Proof** (command),
**Check yourself** (what to try in the browser).

## F0 Scaffold

- [x] **F0.1 Scaffold and config.** Covers R-SCF-1, 2, 3. Proves AC-SCF-2. Proof: `npm run typecheck && npm run build`. Check yourself: `npm run dev` without `VITE_API_URL` shows the configuration error.
- [x] **F0.2 Test tooling.** Covers R-SCF-4, 5. Proves AC-SCF-9 and the first half of AC-SCF-13 (the not-found test moves to F0.4, which builds that page). Proof: `npm test` and `npm run e2e`.
- [x] **F0.3 API client, errors and query client.** Covers R-SCF-6, 7, 8, 9. Proves AC-SCF-3 to 8, 12. Proof: `npx vitest run src/lib/api`.
- [x] **F0.4 App shell pages.** Covers R-SCF-10. Proves AC-SCF-11 and the second half of AC-SCF-13. Proof: `npx vitest run src/routes`. Check yourself: throw in a component and visit `/nope`.
- [x] **F0.5 Lint rules, CI and deploy config.** Covers R-SCF-11, 12, 13, 14. Proves AC-SCF-1, 10, 14. Proof: `npm run lint` on a file that breaks each rule, then the full set of scripts.

## F1 Sign-in and sessions

- [x] **F1.1 Session store and refresh.** Covers R-AUT-1 to 6, 17. Proves AC-AUT-1, 2, 4, 6, 26 and the session half of AC-AUT-3 and 5 (the redirect to `/login` and the loading screen move to F1.2). Proof: `npx vitest run src/lib/auth`.
- [x] **F1.2 Routing and guards.** Covers R-AUT-5, 7 and the UI half of R-AUT-3. Proves AC-AUT-3, 5, 7, 8. Proof: `npx vitest run src/routes src/lib/auth` and `npm run e2e`. Check yourself: visit `/` signed out. The home page stays a placeholder until F1.7 (R-AUT-14).
- [x] **F1.3 Register and verify email.** Covers R-AUT-8, 9, 15, 16 for these two forms. Proves AC-AUT-9, 10, 12, 13, 24, 25 and the sign-in half of AC-AUT-11 (the header with the user's name is F1.7). Proof: `npx vitest run src/features/auth` and `npm run e2e`. Check yourself: register against the real backend and read the code from the email.
- [x] **F1.4 Password login.** Covers R-AUT-10, and R-AUT-15 and 16 for this form. Proves AC-AUT-14 to 16, 24. Proof: `npx vitest run src/features/auth` and `npm run e2e`. Check yourself: sign in with a wrong password, then with an unverified account. The "Forgot password?" link comes with F1.6 and Google with F1.5.
- [x] **F1.5 Google sign-in.** Covers R-AUT-11. Proves AC-AUT-17 to 19. Proof: `npx vitest run src/features/auth` and `npm run e2e` (the once-only exchange is proved only in the browser run). Check yourself: set `FRONTEND_CALLBACK_URL` in the backend to `http://localhost:5173/auth/callback` and sign in with a real Google account; the backend notes say this has never been tried.
- [ ] **F1.6 Forgot and reset password.** Covers R-AUT-12, 18. Proves AC-AUT-20, 21. Proof: `npx vitest run src/features/auth`.
- [ ] **F1.7 Sign out, header and restore notice.** Covers R-AUT-13, 14, 19. Proves AC-AUT-22, 23, 28, 29. Proof: `npx vitest run src/features/auth`.
- [ ] **F1.8 End to end.** Covers all. Proves AC-AUT-27. Proof: `npm run e2e`. Check yourself: the real-backend run in the F1 spec.
