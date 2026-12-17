# Short note

## Why did you use AI the way you did?

The easy choice was to let AI write the comment or suggest a score. I decided against both. A review written by AI tells the employee nothing about what their manager saw, and a score from AI has nobody behind it.

The harder problem is fairness. A manager with 20 people writes 240 reviews a year and cannot remember what earned a 2 in March. So the same work gets a 2 for one person and a 4 for another, and some scores arrive with no reason at all.

Before a review is submitted, the AI checks three things:

1. Does the comment give a fact for each score?
2. Has the manager described similar work before and given a different score?
3. Did last month's request to the employee get a follow-up?

The second check is why I used retrieval (RAG). It finds the closest sentences in past reviews and shows the manager the actual earlier review. The manager then decides. The check is optional and never blocks a submission.

Employees get the other side of it. They can ask "What should I work on next?" and get an answer from their own reviews only, with links to the months it came from.

## What would you improve with more time?

- **Measure the check.** Record whether managers change a draft after it, and build a set of drafts with known problems to test each prompt change against.
- **Real sign-in.** Replace the demo login with Supabase Auth and move the access rules into row level security.
- **Employee reply.** Let the employee add a response to a review, so that the record has both sides.
- **Edit history.** Saving a month again replaces the review. I would keep the earlier version.
- **More than one manager.** Compare scoring between managers, which is where unfairness is hardest to see.
