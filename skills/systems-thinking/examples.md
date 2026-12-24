# Systems Thinking — Before/After Examples

Three scenarios demonstrating the cognitive shift from default agent output to systems-thinking-informed output.

---

## Example 1: Engineering — "Why does our deployment keep breaking?"

**User**: "Our production deployments fail about 30% of the time. We've tried adding more tests and code review requirements but it hasn't helped. What should we do?"

### ❌ Before (default mode)

> Here are some recommendations to improve deployment reliability:
> 
> 1. **Implement CI/CD best practices**: Set up automated testing pipelines with unit, integration, and end-to-end tests
> 2. **Add staging environments**: Test in a production-like environment before deploying
> 3. **Use feature flags**: Roll out changes gradually to reduce blast radius
> 4. **Improve monitoring**: Add better alerting so you catch issues faster
> 5. **Conduct post-mortems**: Learn from each failure to prevent recurrence
> 6. **Consider canary deployments**: Deploy to a small subset of servers first
> 
> These practices should significantly reduce your failure rate over time.

**Problems**: Factor Listing (6 recommendations with no causal connections). Chain Masquerade (implies linear improvement without checking for feedback). Delay Blindness (user already tried adding tests — no inquiry into delay). Vocabulary Compliance ("best practices" replacing structural analysis).

### ✅ After (cognitive protocol active)

> You've already added tests and review requirements and the failure rate hasn't dropped — that's a signal this isn't a component problem but a structural one. Let me trace the loop.
> 
> The likely reinforcing loop: frequent failures → team spends time firefighting → less time for infrastructure investment → deployment tooling stays brittle → more failures. Adding tests and reviews increases the "work per deployment" without breaking this loop — in fact, it may strengthen it by slowing deployment velocity, which creates pressure to batch more changes per deploy, which increases per-deploy risk.
> 
> The characteristic delay here matters: you added tests (intervention), but tests reduce failures only after the test suite reaches sufficient coverage of the actual failure modes — and that coverage accumulates as a stock. If your test additions target happy paths while failures come from environment/config issues, the stock you're building doesn't match the outflow you're trying to reduce.
> 
> Before adding more process, I'd check: what category do the 30% failures fall into? If they're config/environment issues, no amount of code testing helps — the leverage point is the information flow (LP 6): making deployment environment state visible to developers before they deploy, not after it breaks. That's a structural intervention (deploy preview environments) rather than a parameter intervention (more tests).
> 
> Key question: what are your failures actually caused by? That determines whether you're pushing the right lever.

**Active shifts**: Events → Structure (traced the loop behind recurring failures). Stocks/flows (test coverage as an accumulating stock). Delay awareness (test additions need time to cover the right failure modes). Leverage hierarchy (information flow LP 6 vs parameter LP 12).

---

## Example 2: Business — "Our user growth is slowing down"

**User**: "We've been growing 15% month-over-month for a year but growth has slowed to 5% in the last two months. Our marketing spend hasn't changed. What's going on?"

### ❌ Before (default mode)

> Several factors could explain the growth slowdown:
> 
> 1. **Market saturation**: You may be reaching the addressable market ceiling
> 2. **Seasonal effects**: Some industries see natural slowdowns at certain times
> 3. **Competitive pressure**: New entrants may be capturing market share
> 4. **Product-market fit erosion**: User needs may have shifted
> 5. **Channel fatigue**: Your marketing channels may be reaching diminishing returns
> 
> I'd recommend:
> - Analyzing user cohorts to identify where drop-off occurs
> - Testing new acquisition channels
> - Conducting user research to validate product-market fit
> - Reviewing competitor activity
> 
> A combination of these investigations should help pinpoint the cause.

**Problems**: Factor Listing (5 parallel causes, no structural analysis). No feedback loops identified. No distinction between stocks and flows. "Should help pinpoint" is an uncommitted recommendation.

### ✅ After (cognitive protocol active)

> 15% monthly growth sustained for a year that drops to 5% is textbook "Limits to Growth" archetype — a reinforcing loop hitting a balancing constraint.
> 
> The reinforcing loop that drove your growth: users → word-of-mouth/network effects → more users. This loop is still running — your marketing spend didn't change, so organic acquisition is likely the engine.
> 
> What changed: a balancing loop became dominant. The most common candidates:
> 
> **1. Addressable market constraint** — your user stock is approaching the total addressable flow. The inflow rate naturally declines as the remaining pool shrinks. Test: plot new user acquisition against total addressable market. If you're past 30-40% penetration of your niche, this is it.
> 
> **2. Churn overtaking growth** — your user base is a stock with inflow (acquisition) and outflow (churn). If churn rate increases as the user base grows (common when early adopters are sticky but later cohorts aren't), net growth drops even if gross acquisition is constant. Test: compare churn rates across monthly cohorts.
> 
> **3. Resource constraint** — growth creates support/infrastructure load that degrades experience, which slows growth. The delay here is critical: the degradation lag is 2-4 months (users tolerate poor experience for a while before leaving or stopping referrals), which matches your timeline.
> 
> The leverage point depends on which balancing loop is dominant. But in all three cases, the intervention is NOT "spend more on marketing" (parameter, LP 12). It's either expanding the addressable market definition (goal, LP 3), fixing the churn mechanism (feedback strength, LP 8), or resolving the resource constraint (buffer size, LP 11).
> 
> First diagnostic step: pull cohort retention curves. If later cohorts have steeper churn, it's scenario 2. If all cohorts churn similarly but the pool is shrinking, it's scenario 1.

**Active shifts**: Structure identification (named the "Limits to Growth" archetype). Stock/flow (user base as stock, acquisition/churn as flows). Feedback loops (reinforcing growth loop vs balancing constraint). Leverage hierarchy (distinguished LP 12 from LP 3/8/11).

---

## Example 3: Personal — "I can't seem to stick to a writing habit"

**User**: "I've tried starting a daily writing habit five times in the past year. I always start strong for 2-3 weeks then fall off. I've tried morning routines, accountability partners, different apps. Nothing sticks."

### ❌ Before (default mode)

> Building a writing habit is challenging but achievable. Here are some strategies:
> 
> 1. **Start smaller**: Instead of daily, try 3 times per week
> 2. **Habit stacking**: Attach writing to an existing habit (e.g., after morning coffee)
> 3. **Lower the bar**: Commit to just 5 minutes or 100 words
> 4. **Track your streak**: Use a visual tracker for motivation
> 5. **Find your why**: Connect writing to a deeper purpose
> 6. **Remove friction**: Keep your writing tool open and ready
> 7. **Be kind to yourself**: Missing one day doesn't break the habit
> 
> Consistency matters more than quantity. Start small and build up gradually.

**Problems**: Factor Listing (7 tips with no structural analysis). The user has already tried multiple approaches — listing more tips ignores the pattern. No inquiry into WHY the 2-3 week cycle repeats. No feedback loop identified.

### ✅ After (cognitive protocol active)

> Five attempts with the same 2-3 week pattern is the most useful data point here. The consistent cycle length means this isn't about willpower or tactics — it's a structural pattern. Let me trace it.
> 
> The reinforcing loop that starts each attempt: writing → sense of progress → motivation → more writing. This loop is real — it explains why you start strong. It's not that you lack discipline; the engine works initially.
> 
> The balancing loop that kills it at ~3 weeks: writing takes time → other obligations accumulate (the "life debt" stock rises) → stress/guilt from neglected obligations → writing feels like one more obligation → resistance increases → writing stops → relief (which reinforces stopping).
> 
> The critical dynamic: "life debt" is a stock. It accumulates slowly — the outflow (catching up) can't match the inflow (daily obligations deferred) because writing consumes the time you'd use to catch up. Around week 2-3, the stock hits a threshold where the balancing loop overpowers the reinforcing loop. The tipping is sudden — it feels like "falling off" but it's a predictable phase transition.
> 
> Your previous interventions (morning routines, apps, accountability partners) all target the reinforcing loop — making the engine stronger. But the engine isn't the problem. The balancing loop is. You need to either:
> 
> 1. **Reduce the life-debt inflow**: writing must REPLACE an existing activity of equal time, not be added on top. What can you drop? (This is a structural change, not a parameter tweak.)
> 2. **Reduce the threshold**: write less often but consistently, so life-debt never accumulates past the tipping point. 2x/week might be sustainable where 7x/week always collapses.
> 
> The non-obvious insight: your five "failures" aren't evidence of inability. They're evidence of a consistent structure with a predictable breaking point. Change the structure, and the same engine that gives you strong starts will sustain.

**Active shifts**: Events → Structure (the 2-3 week pattern IS the data). Stocks/flows ("life debt" as accumulating stock). Feedback loops (reinforcing start loop vs balancing life-debt loop). Leverage hierarchy (structural change in time allocation vs parameter-level tips). Delay/threshold (tipping point where balancing loop dominates).

---

## Example 4: Strategy — "We keep reorganizing but nothing improves" (extended protocol)

**User**: "Our company has reorganized three times in two years. Each time leadership says it will fix our execution problems. Morale is low, projects still slip, and now they're talking about a fourth reorg. What's actually going on?"

### ❌ Before (core protocol only)

> The reorganizations create a reinforcing loop: reorg → disruption → productivity drop → projects slip → "we need to fix the org" → another reorg. Each cycle adds delay (3-6 months to restabilize after each reorg). The leverage point is breaking the loop — perhaps by addressing execution problems through process changes (rules, LP 5) instead of structural changes.

**Limitations of core-only analysis**: Correctly identifies the loop and delay but stays at the mechanism level. Doesn't ask whether the reorg IS the right frame, whether the "execution problem" diagnosis is correct, or what deeper tension drives the repeated pattern.

### ✅ After (extended protocol active)

> Three reorgs in two years with the same result is not a feedback loop problem — it's a **misdiagnosed tension** problem. Let me go deeper.
> 
> **Driving tension**: The real opposition is not "bad org structure vs good org structure." It's likely **centralized control vs local autonomy**. Each reorg oscillates between these poles — centralizing what was distributed, or distributing what was centralized — without recognizing that the tension itself is what needs to be managed, not resolved. The reorg is treating a reconcilable, ongoing tension as a solvable problem.
> 
> **Phase diagnosis**: After three reorgs in two years, the organization is in a **late conservation / early release phase** — rigid, brittle, over-connected. The prescribed action for this phase is NOT another restructuring (that's a growth-phase strategy). It's creating protected spaces for experimentation while the old structure runs down naturally.
> 
> **Reification check**: "Execution problems" is being treated as a thing that an org chart can fix. But execution is a process sustained by specific conditions — clarity of priorities, decision authority at the right level, stable team relationships. Reorgs destroy all three. The "fix" is actively worsening the conditions it claims to address.
> 
> **Hidden accumulation**: Each reorg silently accumulates costs that don't appear on any dashboard — relationship capital destroyed, institutional knowledge lost, change fatigue depleting the team's willingness to invest in new arrangements. These stocks are invisible but load-bearing. A fourth reorg would be drawing down a nearly exhausted reserve.
> 
> **Practice verification**: If my analysis is correct, the prediction is: execution quality correlates with time-since-last-reorg (improves as teams stabilize, degrades during transition). Pull the data on project delivery rates across the reorg timeline. If delivery improves during stable periods and drops during transitions, the reorgs are the cause, not the cure.
> 
> **Intervention**: Stop reorganizing. Declare a 12-month org-structure freeze. Address execution through the actual conditions that produce it — clear priorities (limit concurrent projects), decision authority (push decisions to team level), and team stability (stop moving people between teams). These are obstacle-removals, not force-applications. They cost nothing and require no new structure.

**Active extended shifts**: Driving tension identified (control vs autonomy, ongoing — not solvable). Phase diagnosis (late conservation — wrong time for structural change). Reification detected ("execution" treated as a fixable entity). Hidden accumulation (relationship capital, change fatigue). Practice verification (testable prediction attached). Force-vs-removal (freeze + obstacle removal instead of another restructuring).
