import { Link } from "react-router-dom";
import BottomNav from "@/components/BottomNav";

const RewardsHowItWorks = () => (
  <div className="page-surface min-h-screen bg-background text-foreground">
    <header className="sticky top-0 z-30 border-b border-border/70 bg-background">
      <div className="mx-auto flex h-14 max-w-3xl items-center px-4">
        <Link to="/rewards?tab=coins" className="inline-flex min-h-10 items-center text-sm font-bold text-muted-foreground hover:text-foreground">
          <span aria-hidden="true" className="mr-2 text-lg">←</span> Rewards Center
        </Link>
      </div>
    </header>

    <main className="mx-auto max-w-3xl px-5 pb-32 pt-8 sm:px-8 sm:pt-12">
      <p className="text-[10px] font-black uppercase tracking-[0.2em] text-amber-600 dark:text-amber-300">iBlix Coins &amp; Invites</p>
      <h1 className="mt-2 text-3xl font-black leading-tight sm:text-4xl">How rewards work</h1>
      <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground">
        Earn iBlix Coins by playing the daily movie quiz or inviting a friend. Your balance belongs to your account and is available whenever you sign in. Here is what to expect at every step.
      </p>

      <ol className="mt-8">
        <li className="border-t border-border py-6 sm:grid sm:grid-cols-[3rem_1fr] sm:gap-4">
          <span className="text-sm font-black tabular-nums text-primary">01</span>
          <div>
            <h2 className="mt-1 text-lg font-black sm:mt-0">Answer the daily movie quiz</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Open the Daily Quiz and choose one answer to the movie question. You have one attempt per account each day. A correct answer adds 10 coins to your balance; an incorrect answer does not earn coins. The quiz refreshes at midnight East Africa Time, so you can try again with a new question the following day.
            </p>
            <Link to="/daily-quiz" className="mt-3 inline-flex min-h-10 items-center font-bold text-primary hover:underline">
              Play today&apos;s quiz <span aria-hidden="true" className="ml-2">→</span>
            </Link>
          </div>
        </li>

        <li className="border-t border-border py-6 sm:grid sm:grid-cols-[3rem_1fr] sm:gap-4">
          <span className="text-sm font-black tabular-nums text-primary">02</span>
          <div>
            <h2 className="mt-1 text-lg font-black sm:mt-0">Share your personal invite link</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              In Coins &amp; Invites, select Share invite link and send it to someone who is new to iBlix. They need to create their account using your link and confirm their email within 7 days of signing up. Creating an account by itself does not award coins.
            </p>
          </div>
        </li>

        <li className="border-t border-border py-6 sm:grid sm:grid-cols-[3rem_1fr] sm:gap-4">
          <span className="text-sm font-black tabular-nums text-primary">03</span>
          <div>
            <h2 className="mt-1 text-lg font-black sm:mt-0">You and your friend earn together</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Once an eligible invited member completes their first successful paid Premium payment, iBlix credits 100 coins to your account and 100 coins to theirs. The bonus is awarded once per eligible invited account, after the payment is confirmed. Self-referrals do not qualify.
            </p>
          </div>
        </li>

        <li className="border-t border-border py-6 sm:grid sm:grid-cols-[3rem_1fr] sm:gap-4">
          <span className="text-sm font-black tabular-nums text-primary">04</span>
          <div>
            <h2 className="mt-1 text-lg font-black sm:mt-0">Redeem 400 coins for download access</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              When your balance reaches 400 coins, choose Redeem 400 coins in the rewards panel. The balance is deducted and 3 days of download access are added to your account. If you already have Premium time or an active coin pass, the new 3 days begin after that access ends. Streaming is already free on iBlix.
            </p>
          </div>
        </li>
      </ol>

      <section className="border-y border-border py-5" aria-labelledby="reward-rules-title">
        <h2 id="reward-rules-title" className="text-base font-black">A few important details</h2>
        <ul className="mt-3 space-y-2 text-sm leading-relaxed text-muted-foreground">
          <li>Coins are virtual rewards. They have no cash value and cannot be transferred to another account.</li>
          <li>Quiz coins are awarded only for a correct answer, and one attempt is recorded per day.</li>
          <li>Invite bonuses depend on the new member signing up with your link, confirming their email in time, and completing their first successful paid Premium payment.</li>
          <li>Your coin balance and successful invite count are shown in the Coins &amp; Invites panel.</li>
        </ul>
      </section>

      <Link to="/rewards?tab=coins" className="mt-6 inline-flex min-h-11 items-center justify-center bg-primary px-5 text-sm font-black text-primary-foreground hover:bg-primary/90">
        Go to Coins &amp; Invites
      </Link>
    </main>
    <BottomNav />
  </div>
);

export default RewardsHowItWorks;