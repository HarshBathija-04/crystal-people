import { currentUser, getPeople, getReviews, getSince, type Person, type Review } from "@/lib/db";
import { monthName, months } from "@/lib/months";
import { DIMENSIONS, LABEL } from "@/lib/verify";
import AnimatedContent from "@/components/react-bits/AnimatedContent";
import BlurText from "@/components/react-bits/BlurText";
import Counter from "@/components/react-bits/Counter";
import Prism from "@/components/react-bits/Prism";
import SpotlightCard from "@/components/react-bits/SpotlightCard";
import { login } from "./actions";
import Ask from "./ask";
import ReviewForm, { Chips } from "./review-form";
import ScoreCard from "./score-card";
import Shell, { Avatar, Icon, Logo } from "./shell";

type Query = { month?: string; person?: string };

export default async function Page({ searchParams }: { searchParams: Promise<Query> }) {
  const user = await currentUser();
  if (!user) return <Login />;
  return user.role === "manager" ? <Manager user={user} {...await searchParams} /> : <Employee user={user} />;
}

async function Login() {
  const people = await getPeople();
  return (
    <main className="login">
      <div className="stage">
        <div className="prism-wrap" aria-hidden="true">
          <Prism animationType="3drotate" colors={["#1f6feb", "#7db4ff", "#5ce1d0", "#ffffff"]} glow={0.9} scale={1.7} timeScale={0.35} />
        </div>
        <p className="line">See every side of the work.</p>
      </div>
      <div className="door">
        <strong className="brand"><Logo /> Crystal People</strong>
        <h1>Sign in</h1>
        <p>Monthly check-ins for a team of 20.</p>
        <form action={login}>
          <label htmlFor="id">Continue as</label>
          <select id="id" name="id" defaultValue={people.find((p) => p.role === "manager")?.id}>
            {(["manager", "employee"] as const).map((role) => (
              <optgroup key={role} label={role === "manager" ? "Manager" : "Employees"}>
                {people.filter((p) => p.role === role).map((p) => (
                  <option key={p.id} value={p.id}>{p.name}, {p.job}</option>
                ))}
              </optgroup>
            ))}
          </select>
          <button className="primary">Sign in</button>
        </form>
        <p className="hint">This is a demo, so there is no password. All people are fictional.</p>
      </div>
    </main>
  );
}

// ---------- Manager ----------

async function Manager({ user, month: wanted, person }: Query & { user: Person }) {
  const options = months();
  const month = wanted && options.includes(wanted) ? wanted : options[0];
  const [people, all] = await Promise.all([getPeople(), getSince(options.at(-1)!)]);
  const team = people.filter((p) => p.role === "employee");
  const done = new Set(all.filter((r) => r.month === month).map((r) => r.employee_id));
  const link = (id: string) => `/?month=${month}&person=${id}`;
  const selected = team.find((p) => p.id === person);
  const todo = team.find((p) => !done.has(p.id)) ?? team[0];

  return (
    <Shell user={user} links={[
      { href: `/?month=${month}`, label: "Overview", icon: "home", current: !selected },
      { href: link(todo.id), label: "Reviews", icon: "review", current: !!selected },
    ]}>
      {selected
        ? <ReviewPage {...{ team, month, done, link, selected }} />
        : <Overview {...{ user, team, all, month, options, done, link, todo }} />}
    </Shell>
  );
}

type Common = { team: Person[]; month: string; done: Set<string>; link: (id: string) => string };

function Overview({ user, team, all, month, options, done, link, todo }: Common & { user: Person; all: Review[]; options: string[]; todo: Person }) {
  const hour = Number(new Date().toLocaleString("en-GB", { hour: "2-digit", hour12: false, timeZone: "Asia/Kolkata" }));
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  // A month counts towards the average only when at least half the team has a review.
  const full = [...options].reverse().filter((m) => m <= month && all.filter((r) => r.month === m).length >= team.length / 2);
  const average = (m: string, d: (typeof DIMENSIONS)[number]) => {
    const rows = all.filter((r) => r.month === m);
    return rows.reduce((sum, r) => sum + r[d], 0) / rows.length;
  };
  const latest = (id: string) => all.filter((r) => r.employee_id === id && r.month <= month).sort((a, b) => b.month.localeCompare(a.month));
  const dropped = team.flatMap((p) => {
    const [now, before] = latest(p.id);
    return now && before ? DIMENSIONS.filter((d) => now[d] < before[d]).map((d) => ({ p, d, now, from: before[d] })) : [];
  }).sort((a, b) => (b.from - b.now[b.d]) - (a.from - a.now[a.d]) || a.now[a.d] - b.now[b.d]);

  return (
    <>
      <div className="top">
        <div role="heading" aria-level={1} className="h1"><BlurText text={`${greeting}, ${user.name.split(" ")[0]}`} delay={70} distance={14} /></div>
        <form className="month">
          <label className="sr" htmlFor="month">Month</label>
          <select id="month" name="month" defaultValue={month} key={month}>
            {options.map((m) => <option key={m} value={m}>{monthName(m)}</option>)}
          </select>
          <button>Show</button>
        </form>
      </div>

      <AnimatedContent trigger="mount" stagger={0.08} distance={28} duration={0.7} className="stats">
        <SpotlightCard theme="light" spotlightColor="#1f6feb" intensity={0.3} className="card progress-card">
          <h2>{monthName(month)}</h2>
          <p className="big">
            <Counter value={done.size} fontSize={44} fontWeight={700} motionBlur={false} />
            <small>of {team.length} reviewed</small>
          </p>
          <progress value={done.size} max={team.length} aria-label="Reviews finished" />
          {done.size < team.length
            ? <a className="button light" href={link(todo.id)}>Review {todo.name.split(" ")[0]}</a>
            : <p>Every review is finished.</p>}
        </SpotlightCard>
        {DIMENSIONS.map((d) => (
          <ScoreCard key={d} dimension={d} decimals={1} points={full.map((m) => ({ month: m, value: average(m, d) }))} />
        ))}
      </AnimatedContent>

      <div className="columns">
        <section className="card roster">
          <h2>Team</h2>
          <ul>
            {team.map((p) => {
              const [last] = latest(p.id);
              return (
                <li key={p.id}>
                  <a href={link(p.id)}>
                    <Avatar name={p.name} />
                    <span className="name">{p.name}<small>{p.job}</small></span>
                    {last && <Chips scores={last} />}
                    <span className={done.has(p.id) ? "state done" : "state"}>{done.has(p.id) ? "Reviewed" : "To review"}</span>
                  </a>
                </li>
              );
            })}
          </ul>
          <p className="key">{DIMENSIONS.map((d) => <span key={d} className={d}>{LABEL[d]}</span>)}</p>
        </section>

        <section className="card drops">
          <h2><Icon name="alert" /> Scores that fell</h2>
          <p className="hint">Latest review compared with the one before.</p>
          {dropped.length === 0 && <p>No score fell.</p>}
          <ul>
            {dropped.slice(0, 8).map(({ p, d, now, from }) => (
              <li key={p.id + d}>
                <a href={link(p.id)}>
                  <Avatar name={p.name} />
                  <span className="name">{p.name}<small>{LABEL[d]}, {monthName(now.month)}</small></span>
                  <span className="fell"><span className="sr">from </span>{from}<span aria-hidden="true"> › </span><span className="sr"> to </span><b>{now[d]}</b></span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}

async function ReviewPage({ team, month, done, link, selected }: Common & { selected: Person }) {
  const history = await getReviews(selected.id);
  const at = team.indexOf(selected);
  const next = [...team.slice(at + 1), ...team.slice(0, at)].find((p) => !done.has(p.id));
  return (
    <>
      <nav className="faces" aria-label="Choose a person">
        {team.map((p) => (
          <a key={p.id} href={link(p.id)} aria-current={p.id === selected.id ? "page" : undefined} title={p.name}>
            <Avatar name={p.name} />
            <span>{p.name.split(" ")[0]}</span>
            {done.has(p.id) && <i><span className="sr">Reviewed</span></i>}
          </a>
        ))}
      </nav>
      <div className="person">
        <Avatar name={selected.name} large />
        <div>
          <h1>{selected.name}</h1>
          <p>{selected.job}. Review for {monthName(month)}.</p>
        </div>
      </div>
      <ReviewForm
        key={`${selected.id}${month}`}
        employeeId={selected.id}
        month={month}
        past={history.filter((r) => r.month < month)}
        saved={history.find((r) => r.month === month)}
        next={next && { name: next.name, href: link(next.id) }}
      />
    </>
  );
}

// ---------- Employee ----------

async function Employee({ user }: { user: Person }) {
  const reviews = await getReviews(user.id);
  const oldest = [...reviews].reverse();
  return (
    <Shell user={user} links={[
      { href: "#scores", label: "Scores", icon: "chart" },
      { href: "#timeline", label: "Timeline", icon: "clock" },
      { href: "#ask", label: "Ask", icon: "chat" },
    ]}>
      <div className="top">
        <div role="heading" aria-level={1} className="h1"><BlurText text={`Hello, ${user.name.split(" ")[0]}`} delay={70} distance={14} /></div>
      </div>
      {reviews.length === 0 ? <p className="card">Your manager has not added a review yet.</p> : (
        <>
          <AnimatedContent id="scores" trigger="mount" stagger={0.08} distance={28} duration={0.7} className="stats three">
            {DIMENSIONS.map((d) => (
              <ScoreCard key={d} dimension={d} points={oldest.map((r) => ({ month: r.month, value: r[d] }))} />
            ))}
          </AnimatedContent>
          <div className="columns">
            <section id="timeline">
              <h2>Timeline</h2>
              <ol className="timeline">
                {reviews.map((r) => (
                  <li key={r.id} id={`review-${r.id}`} tabIndex={-1}>
                    <AnimatedContent distance={24} duration={0.6} className="card">
                      <h3>{monthName(r.month)} <Chips scores={r} /></h3>
                      <p>{r.comment}</p>
                    </AnimatedContent>
                  </li>
                ))}
              </ol>
            </section>
            <Ask months={reviews.map(({ id, month }) => ({ id, month }))} />
          </div>
        </>
      )}
    </Shell>
  );
}
