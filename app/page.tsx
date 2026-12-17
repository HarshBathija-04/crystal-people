import { currentUser, getMonth, getPeople, getReviews } from "@/lib/db";
import { monthName, months } from "@/lib/months";
import { DIMENSIONS, LABEL, type Dimension, type Scores } from "@/lib/verify";
import { login, logout } from "./actions";
import Ask from "./ask";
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
      <h1>Crystal People</h1>
      <p>Monthly performance check-ins. This is a demo, so choose a person to sign in. There is no password.</p>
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
      </form>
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
  const last = history.find((r) => r.month < month);
  const at = team.indexOf(selected);
  const next = [...team.slice(at + 1), ...team.slice(0, at)].find((p) => !isDone(p.id));
  const link = (id: string) => `/?month=${month}&person=${id}`;

  return (
    <main className="split">
      <nav aria-label="Team">
        <form className="month">
          <label htmlFor="month">Month</label>
          <select id="month" name="month" defaultValue={month} key={month}>
            {options.map((m) => <option key={m} value={m}>{monthName(m)}</option>)}
          </select>
          <button>Show</button>
        </form>
        <p className="count">{done.length} of {team.length} reviewed</p>
        <ul className="team">
          {team.map((p) => (
            <li key={p.id}>
              <a href={link(p.id)} aria-current={p.id === selected.id ? "page" : undefined}>
                <span>{p.name}<small>{p.job}</small></span>
                {isDone(p.id) && <span className="done">Reviewed</span>}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <section>
        <h1>{selected.name}</h1>
        <p className="sub">{selected.job}. Review for {monthName(month)}.</p>
        {last && (
          <div className="last">
            <h2>Last review, {monthName(last.month)}</h2>
            <ScoreRow scores={last} />
            <p>{last.comment}</p>
          </div>
        )}
        <ReviewForm
          key={`${selected.id}${month}`}
          employeeId={selected.id}
          month={month}
          saved={history.find((r) => r.month === month)}
          next={next && { name: next.name, href: link(next.id) }}
        />
      </section>
    </main>
  );
}

async function Employee({ id }: { id: string }) {
  const reviews = await getReviews(id);
  return (
    <main className="mine">
      <h1>Your reviews</h1>
      {reviews.length === 0 ? <p>Your manager has not added a review yet.</p> : <Ask months={reviews.map(({ id, month }) => ({ id, month }))} />}
      <ol className="timeline">
        {reviews.map((r, i) => (
          <li key={r.id} id={`review-${r.id}`} tabIndex={-1}>
            <h2>{monthName(r.month)}</h2>
            <ScoreRow scores={r} before={reviews[i + 1]} />
            <p>{r.comment}</p>
          </li>
        ))}
      </ol>
    </main>
  );
}

function ScoreRow({ scores, before }: { scores: Scores; before?: Scores }) {
  const change = (d: Dimension) => (before ? scores[d] - before[d] : 0);
  return (
    <dl className="scores">
      {DIMENSIONS.map((d) => (
        <div key={d}>
          <dt>{LABEL[d]}</dt>
          <dd>
            <span className="num">{scores[d]}</span>
            <span className="ticks" aria-hidden="true">
              {[1, 2, 3, 4, 5].map((n) => <i key={n} className={n <= scores[d] ? "on" : ""} />)}
            </span>
            {change(d) !== 0 && <small>{change(d) > 0 ? `Up ${change(d)}` : `Down ${-change(d)}`}</small>}
          </dd>
        </div>
      ))}
    </dl>
  );
}
