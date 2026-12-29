import React from 'react';
import { Link } from 'react-router-dom';
import { Check, Github, Linkedin, MessageCircle, Phone } from 'lucide-react';
import { DATA_USE, FEATURES, PROJECT_URL, REASONS, STEPS, TEAM, VALUES } from '../components/about/aboutContent';
import { RouteArt } from '../components/auth/AuthLayout';
import Logo from '../components/common/Logo';
import { Face, Row, RowList } from '../components/home/HomeParts';
import { VEHICLES, VehicleArt } from '../components/journey/vehicles';
import { isResponder } from '../components/layout/navigation';
import { CARD, PRESS } from '../components/setup/formParts';
import { cn } from '../utils/cn';

const BUTTON = cn('inline-flex min-h-control w-full items-center justify-center gap-2 rounded-control px-5 text-center font-semibold', PRESS);
const FILLED = 'sheen bg-primary text-primary-on shadow-raise';
const SOFT = 'border border-line bg-surface text-ink shadow-raise';

const Section = ({ id, title, intro, children }) => (
  <section aria-labelledby={id}>
    <h2 id={id} className="text-balance text-title">{title}</h2>
    {intro && <p className="mt-1 max-w-[65ch] text-pretty text-muted">{intro}</p>}
    <div className="mt-4">{children}</div>
  </section>
);

/** A link to another site. */
const OutLink = ({ href, label, className, children }) => (
  <a href={href} target="_blank" rel="noopener noreferrer" aria-label={`${label} (opens a new tab)`} className={className}>
    {children}
  </a>
);

const Vehicles = () => (
  <ul className="mt-5 grid grid-cols-5 gap-1 border-t border-line pt-4">
    {VEHICLES.map(({ value, label }) => (
      <li key={value} className="flex min-w-0 flex-col items-center gap-1 text-center text-small text-muted">
        <VehicleArt value={value} className="h-8 w-full max-w-[56px] text-primary" />
        {label}
      </li>
    ))}
  </ul>
);

/** The steps as stops on one road. */
const Road = () => (
  <ol className={cn(CARD, 'p-5')}>
    {STEPS.map(({ title, detail }, index) => (
      <li key={title} className="relative flex gap-4 pb-6 last:pb-0">
        {index < STEPS.length - 1 && <span className="absolute bottom-0 left-[17px] top-9 w-1.5 bg-tint" aria-hidden="true" />}
        <span
          className={cn(
            'relative grid h-10 w-10 shrink-0 place-items-center rounded-full font-bold tabular-nums',
            index === STEPS.length - 1 ? 'bg-logo-petal text-logo-wine' : 'bg-primary text-primary-on'
          )}
          aria-hidden="true"
        >
          {index + 1}
        </span>
        <div className="min-w-0 pt-1.5">
          <h3 className="font-bold">{title}</h3>
          <p className="text-pretty text-muted">{detail}</p>
        </div>
      </li>
    ))}
  </ol>
);

const Person = ({ name, role, photo, about, github, linkedin }) => (
  <li className={cn(CARD, 'flex flex-col p-5')}>
    <div className="flex items-center gap-4">
      <Face name={name} photo={photo} className="h-20 w-20 border-4 text-title" />
      <div className="min-w-0">
        <h3 className="break-words text-lead leading-snug">{name}</h3>
        <p className="text-small font-semibold text-primary">{role}</p>
      </div>
    </div>
    <p className="mt-4 text-pretty text-muted">{about}</p>
    <div className="mt-auto flex flex-wrap gap-2 pt-4">
      {[
        [Github, 'GitHub', github],
        [Linkedin, 'LinkedIn', linkedin],
      ].map(
        ([Icon, site, href]) =>
          href && (
            <OutLink key={site} href={href} label={`${name} on ${site}`} className={cn('inline-flex min-h-touch items-center gap-2 rounded-control bg-tint px-4 font-semibold text-primary', PRESS)}>
              <Icon className="h-5 w-5" aria-hidden="true" />
              {site}
            </OutLink>
          )
      )}
    </div>
  </li>
);

const nextSteps = (user) => {
  if (!user) return { title: 'Travel with someone watching', links: [['/register', 'Create an account'], ['/login', 'Sign in']] };
  if (isResponder(user)) return { title: 'See who needs you now', links: [['/notifications', 'Open alerts'], ['/live-danger-feed', 'See dangers']] };
  return { title: 'Going somewhere?', links: [['/log-journey', 'Start a ride'], ['/profile', 'Check your guardians']] };
};

/** Opens for everyone, with or without an account. */
export const About = ({ user, onAskAssistant }) => {
  const next = nextSteps(user);

  return (
    <div className="arrive mx-auto w-full max-w-xl space-y-12 pb-4 lg:max-w-3xl">
      <div className="space-y-3">
        <header className="surface-deep streets flex min-h-[220px] flex-col justify-end overflow-hidden rounded-sheet p-5 shadow-float">
          <RouteArt />
          <h1 className="text-small font-semibold text-deep-muted">About the platform, version 2</h1>
          <p className="mt-1 max-w-[62%] text-balance text-alert">Nobody has to travel alone</p>
        </header>

        <div className={cn(CARD, 'p-5')}>
          <p className="text-pretty">
            Path Prohori is a safety app for daily travel in Bangladesh. It is for anyone who rides to work, class or home, and for the family and friends who wait for them.
          </p>
          <p className="mt-3 text-pretty text-muted">
            One app shows the dangers around you, lets people you trust follow your ride, and calls them when something goes wrong.
          </p>
          <Vehicles />
        </div>
      </div>

      <Section id="about-story" title="The story behind it">
        <div className="max-w-[65ch] space-y-3 text-pretty">
          <p>Going home late often means the same phone calls: Where are you? Which road? Why did you not pick up? The person travelling is busy, and the person waiting knows nothing.</p>
          <p>Most people also learn about a dark street or a snatching spot by word of mouth, often too late. And when something does happen, finding the phone, the number and the words takes time nobody has.</p>
          <p>Path Prohori began as an answer to these problems. Four students of BRAC University built it as a course project in 2026. This is version 2, redesigned for phones, with clearer words and safer alarms.</p>
        </div>
      </Section>

      <div className="grid gap-3 lg:grid-cols-2">
        <section aria-labelledby="about-mission" className="rounded-sheet bg-logo-petal p-5 shadow-raise">
          <h2 id="about-mission" className="text-title">Our mission</h2>
          <p className="mt-2 text-pretty">To make sure that the people you trust know where you are on the way, and find out quickly when you need them.</p>
        </section>
        <section aria-labelledby="about-vision" className={cn(CARD, 'p-5')}>
          <h2 id="about-vision" className="text-title">Our vision</h2>
          <p className="mt-2 text-pretty">A country where people warn each other about dangers on the road, and where arriving safely is not a matter of luck.</p>
        </section>
      </div>

      <Section id="about-features" title="What you can do with it">
        <div className="grid items-start gap-6 lg:grid-cols-2">
          {FEATURES.map(({ title, items }) => (
            <div key={title}>
              <h3 className="mb-2 font-semibold text-muted">{title}</h3>
              <RowList>
                {items.map((item) => (
                  <Row key={item.title} {...item} />
                ))}
              </RowList>
            </div>
          ))}
        </div>
      </Section>

      <Section id="about-steps" title="How it works">
        <Road />
      </Section>

      <Section id="about-why" title="Why choose Path Prohori">
        <ul className="space-y-4">
          {REASONS.map(({ title, detail }) => (
            <li key={title} className="flex gap-3">
              <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-primary text-primary-on" aria-hidden="true">
                <Check className="h-4 w-4" strokeWidth={3.5} />
              </span>
              <div className="min-w-0">
                <h3 className="font-bold">{title}</h3>
                <p className="text-pretty text-muted">{detail}</p>
              </div>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="about-data" title="Where your data goes" intro="The map services get places, but never your name or your account.">
        <dl className={cn(CARD, 'divide-y divide-line px-4')}>
          {DATA_USE.map(({ title, detail }) => (
            <div key={title} className="py-3">
              <dt className="font-bold">{title}</dt>
              <dd className="text-pretty text-muted">{detail}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section id="about-values" title="What we care about">
        <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {VALUES.map(({ title, detail }) => (
            <li key={title} className={cn(CARD, 'p-4')}>
              <h3 className="font-bold">{title}</h3>
              <p className="mt-1 text-pretty text-small text-muted">{detail}</p>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="about-team" title="The people behind Path Prohori" intro="Four students of BRAC University who designed and built it together.">
        <ul className="grid gap-3 lg:grid-cols-2">
          {TEAM.map((person) => (
            <Person key={person.name} {...person} />
          ))}
        </ul>
      </Section>

      <Section id="about-developers" title="Get in touch with the developers" intro="For technical questions, bug reports, ideas, feedback and working together.">
        <div className="grid gap-3 sm:grid-cols-2">
          <OutLink href={`${PROJECT_URL}/issues`} label="Report a bug or an idea on GitHub" className={cn(BUTTON, SOFT)}>
            <Github className="h-5 w-5" aria-hidden="true" />
            Report a bug or an idea
          </OutLink>
          <OutLink href={TEAM[0].linkedin} label="Write to the lead developer on LinkedIn" className={cn(BUTTON, SOFT)}>
            <Linkedin className="h-5 w-5" aria-hidden="true" />
            Write on LinkedIn
          </OutLink>
        </div>
        <p className="mt-3 text-pretty text-small text-muted">What you write on GitHub is public. Leave out phone numbers, places and names.</p>
      </Section>

      <Section
        id="about-support"
        title="Help with the app"
        intro={
          user
            ? 'Ask Prohori answers questions about the app and about travelling safely. There is no support phone or email.'
            : 'Sign in to ask the assistant, Ask Prohori. There is no support phone or email.'
        }
      >
        <div className="space-y-3">
          {user && (
            <button type="button" onClick={onAskAssistant} className={cn(BUTTON, SOFT)}>
              <MessageCircle className="h-5 w-5" aria-hidden="true" />
              Ask Prohori
            </button>
          )}
          <a href="tel:999" className={cn(BUTTON, 'border-[1.5px] border-danger bg-surface text-danger')}>
            <Phone className="h-5 w-5" aria-hidden="true" />
            In danger? Call 999
          </a>
          <p className="text-pretty text-small text-muted">Path Prohori tells the people you choose. It does not call the police or an ambulance for you.</p>
        </div>
      </Section>

      <section aria-labelledby="about-next" className="surface-deep streets overflow-hidden rounded-sheet p-5 shadow-float">
        <h2 id="about-next" className="text-balance text-title">{next.title}</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {next.links.map(([to, label], index) => (
            <Link key={to} to={to} className={cn(BUTTON, index ? 'bg-white/15' : 'bg-deep-on text-deep')}>
              {label}
            </Link>
          ))}
        </div>
      </section>

      <footer className="flex flex-col items-center gap-3 border-t border-line pt-6 text-center">
        <Logo large className="text-left" />
        <p className="text-small text-muted">Crafted by the team behind Path Prohori</p>
      </footer>
    </div>
  );
};

export default About;
