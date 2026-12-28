/** Who owns what comes from docs/ownership.md. */
const TEAM = [
  {
    name: 'Dev Tank',
    part: 'Data and store',
    built: 'The simulated shop: its shoppers, stock, sales and clock. Also the Watchdog that spots stock at risk.',
    story: 'The shelf, and the warning at 2 pm',
  },
  {
    name: 'Mohammad Arhaan Khan',
    part: 'Orchestration and website',
    built: 'The orchestrator that asks the agents and applies the price rules, sign-in, and this website.',
    story: 'The rules that let ₹42 through',
  },
  {
    name: 'Arjun Goyal',
    part: 'AI and learning',
    built: 'The agents for prices, meal kits, loyalty offers and café deals, plus the nightly learning.',
    story: 'The 30% suggestion, and the lesson after closing',
  },
]

export function Team() {
  return (
    <section id="team" className="team" aria-labelledby="team-title">
      <div className="wrap">
        <h2 id="team-title" className="rise">Three people built this</h2>
        <p className="lead rise">Each of us owned one part of the system, and one part of the story above.</p>
        <ul>
          {TEAM.map(({ name, part, built, story }) => (
            <li key={name} className="rise">
              <div><h3>{name}</h3><span>{part}</span></div>
              <p>{built}</p>
              <p className="team-story"><b>In the story</b>{story}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
