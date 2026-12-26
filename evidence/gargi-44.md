# Gargi and Viva · Phase 44

Run `node tests/gargi44.cjs` for the focused checks and `npm run review` for the local regression suite. The focused checks use an in-memory database, the actual challenge engine and simulated provider replies. They measure application behavior. Live model accuracy and credit savings remain unmeasured.

## What the tests cover

- Generate a failing input for each of the 13 algorithms. Start a Viva, reopen the same question, submit an answer and check that the next turn receives the first exchange. Reject a stale ticket and attempts to open another learner’s run.
- Simulate missing feedback, incorrect arithmetic, unavailable review, low confidence and inconsistent probabilities. Check that proposed full credit requires corroboration and that fallback feedback cites the student's run.
- Check numeric claims in English, Hindi and Hinglish. These checks cover explicit equations and index statements. They cannot establish the correctness of arbitrary prose.
- Send two identical simultaneous questions for the same student and run. Verify they share one generation and review sequence. Force conflicting reviews and check that the unapproved draft stays hidden.

## Provider usage

A Lab tutor answer allows at most five provider calls including retries and reviews. A suggestion request allows four. If the remaining budget cannot cover required review, Gargi discards the draft. A repeated opening of an unanswered Viva reuses its question within the same active session, language and run. This does not change deployment quotas or the C++ tutor.
