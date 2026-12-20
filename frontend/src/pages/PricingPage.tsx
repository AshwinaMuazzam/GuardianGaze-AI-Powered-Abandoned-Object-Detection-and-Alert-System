const tiers = [
  {
    name: 'Pilot',
    price: 'Contact us',
    detail: 'Single building demo with webcam or recorded feeds.',
  },
  {
    name: 'Campus',
    price: 'Custom',
    detail: 'Multi-camera locations, alert workflows, and reporting.',
  },
  {
    name: 'Enterprise',
    price: 'Custom',
    detail: 'Future CCTV / RTSP integration and multi-site rollout.',
  },
]

export function PricingPage() {
  return (
    <section className="mx-auto max-w-6xl px-5 py-16">
      <h1 className="text-4xl font-medium tracking-tight">Pricing</h1>
      <p className="mt-4 max-w-2xl text-lg text-ink/65">
        Placeholder plans for the FYP prototype. Commercial packaging comes later.
      </p>
      <div className="mt-12 grid gap-6 md:grid-cols-3">
        {tiers.map((tier) => (
          <article
            key={tier.name}
            className="rounded-2xl border border-ink/10 bg-white/70 p-6 shadow-sm shadow-ink/5"
          >
            <h2 className="text-2xl font-medium">{tier.name}</h2>
            <p className="mt-3 text-signal-deep font-semibold">{tier.price}</p>
            <p className="mt-3 text-sm leading-relaxed text-ink/65">{tier.detail}</p>
          </article>
        ))}
      </div>
    </section>
  )
}
