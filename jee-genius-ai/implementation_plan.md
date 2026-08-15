# Unified Auth Flow Implementation

The user requested a seamless, modern authentication flow similar to Google's, where entering an email automatically routes them to either "Login" or "Sign Up" based on whether the account exists.

## Proposed Changes

### Backend (`server/routes/auth.js`)
- Add a new endpoint `POST /api/auth/check` that accepts an `email` and returns `{ exists: boolean }`.
- Ensure proper error handling to avoid 500 errors if the DB connection drops.

### Frontend (`src/pages/Landing.jsx`)
- Refactor the Auth Modal into a 2-step flow.
- **Step 1:** Ask for `Email Address` only. Button says "Continue".
- **Step 2:**
  - If the email exists: Ask for `Password`. Button says "Log In".
  - If the email does not exist: Ask for `Name` and `Password`. Button says "Create Account".
- Add a "Back" button in Step 2 to allow changing the email.

## Verification Plan
- Launch the dev server.
- Enter a non-existent email -> Verify it prompts for Name and Password to sign up.
- Enter an existing email -> Verify it prompts only for Password to log in.
- Attempt to sign up and verify successful redirection to the dashboard.
