import { currentUser, getMonth, getPeople, getReviews } from "@/lib/db";
import { monthName, months } from "@/lib/months";
import { DIMENSIONS, LABEL, type Dimension, type Scores } from "@/lib/verify";
import Counter from "@/components/react-bits/Counter";
import StatusMark from "@/components/react-bits/StatusMark";
import { login, logout } from "./actions";
import Ask from "./ask";
import Recorder from "./recorder";
import ReviewForm from "./review-form";

type Search = Promise<{ month?: string; person?: string }>;

export default async function Page({ searchParams }: { searchParams: Search }) {
  const user = await currentUser();
  if (!user) return <Login />;
  return (
    <>
      <header className="bar">
        <strong className="brand">Crystal People</strong>
        <span className="who">{user.name}, {user.job}</span>
        <form action={logout}><button className="link">Sign out</button></form>
      </header>
      {user.role === "manager" ? <Manager {...await searchParams} /> : <Employee id={user.id} />}
    </>
  );
}

async function Login() {
  const people = await getPeople();
  return (
    <main className="login">
      <div className="roll" aria-hidden="true">
        <svg viewBox="0 0 600 900" preserveAspectRatio="xMidYMid slice">
          <path className="quality" pathLength="1" d="M0 260 C60 250 90 300 150 280 S240 200 300 214 S400 268 450 236 S550 150 600 166" />
          <path className="attendance" pathLength="1" d="M0 470 C70 470 80 560 140 566 S230 450 290 446 S390 500 440 470 S540 430 600 436" />
          <path className="teamwork" pathLength="1" d="M0 720 C60 730 110 690 160 694 S260 740 320 690 S420 620 470 636 S560 600 600 584" />
        </svg>
      </div>
      <div className="door">
        <h1>Crystal People</h1>
        <p>Monthly check-ins between a manager and a team of 20. Every score comes with a reason.</p>
        <form action={login}>
          <label htmlFor="id">Sign in as</label>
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
          <p className="hint">This is a demo, so there is no password. All people are fictional.</p>
        </form>
      </div>
    </main>
  );
}

async function Manager({ month: wanted, person }: { month?: string; person?: string }) {
  const options = months();
  const month = wanted && options.includes(wanted) ? wanted : options[0];
  const [people, done] = await Promise.all([getPeople(), getMonth(month)]);
  const team = people.filter((p) => p.role === "employee");
  const isDone = (id: string) => done.some((r) => r.employee_id === id);
  const selected = team.find((p) => p.id === person) ?? team.find((p) => !isDone(p.id)) ?? team[0];
  const history = await getReviews(selected.id);
  const at = team.indexOf(selected);
  const next = [...team.slice(at + 1), ...team.slice(0, at)].find((p) => !isDone(p.id));
  const link = (id: string) => `/?month=${month}&person=${id}`;

  return (
    <main className="split">
      <nav aria-label="Team">
        <form className="choose">
          <label htmlFor="month">Month</label>
          <select id="month" name="month" defaultValue={month} key={month}>
            {options.map((m) => <option key={m} value={m}>{monthName(m)}</option>)}
          </select>
          <label className="small-only" htmlFor="person">Person</label>
          <select className="small-only" id="person" name="person" defaultValue={selected.id} key={selected.id}>
            {team.map((p) => <option key={p.id} value={p.id}>{p.name}{isDone(p.id) ? " (reviewed)" : ""}</option>)}
          </select>
          <button>Show</button>
        </form>
        <p className="count">
          <Counter value={done.length} fontSize={40} fontWeight={800} motionBlur={false} intro={false} />
          <span>of {team.length} reviewed</span>
        </p>
        <ul className="team">
          {team.map((p) => (
            <li key={p.id}>
              <a href={link(p.id)} aria-current={p.id === selected.id ? "page" : undefined}>
                <span aria-hidden="true" className="mark">
                  <StatusMark status={isDone(p.id) ? "done" : "pending"} size={20} color="currentColor" doneColor="currentColor" />
                </span>
                <span>{p.name}<small>{p.job}</small></span>
                {isDone(p.id) && <span className="sr">Reviewed</span>}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <section>
        <h1>{selected.name}</h1>
        <p className="sub">{selected.job}. Review for {monthName(month)}.</p>
        <ReviewForm
          key={`${selected.id}${month}`}
          employeeId={selected.id}
          month={month}
          past={history.filter((r) => r.month < month).reverse()}
          saved={history.find((r) => r.month === month)}
          next={next && { name: next.name, href: link(next.id) }}
        />
      </section>
    </main>
  );
}

async function Employee({ id }: { id: string }) {
  const reviews = await getReviews(id);
  if (!reviews.length) {
    return <main className="mine"><h1>Your reviews</h1><p>Your manager has not added a review yet.</p></main>;
  }
  return (
    <main className="mine">
      <h1>Your reviews</h1>
      <p className="sub">Choose a month to read what your manager wrote.</p>
      <Recorder reviews={[...reviews].reverse()} />
      <div className="columns">
        <Ask months={reviews.map(({ id, month }) => ({ id, month }))} />
        <ol className="timeline">
          {reviews.map((r, i) => (
            <li key={r.id} id={`review-${r.id}`} tabIndex={-1}>
              <h2>{monthName(r.month)}</h2>
              <ScoreRow scores={r} before={reviews[i + 1]} />
              <p>{r.comment}</p>
            </li>
          ))}
        </ol>
      </div>
    </main>
  );
}

function ScoreRow({ scores, before }: { scores: Scores; before?: Scores }) {
  const change = (d: Dimension) => (before ? scores[d] - before[d] : 0);
  return (
    <dl className="scores">
      {DIMENSIONS.map((d) => (
        <div key={d} className={d}>
          <dt>{LABEL[d]}</dt>
          <dd>
            <span className="num">{scores[d]}</span>
            {change(d) !== 0 && <small>{change(d) > 0 ? `up ${change(d)}` : `down ${-change(d)}`}</small>}
          </dd>
        </div>
      ))}
    </dl>
  );
}
