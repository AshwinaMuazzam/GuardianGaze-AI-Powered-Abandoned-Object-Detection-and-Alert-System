import { useState, type FormEvent } from 'react'

export function ContactPage() {
  const [sent, setSent] = useState(false)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSent(true)
  }

  return (
    <section className="mx-auto max-w-xl px-5 py-16">
      <h1 className="text-4xl font-medium tracking-tight">Contact</h1>
      <p className="mt-4 text-lg text-ink/65">
        Reach the GuardianGaze team. This form is a placeholder for now.
      </p>

      {sent ? (
        <p className="mt-10 rounded-xl border border-signal/20 bg-signal/5 px-4 py-3 text-sm text-signal-deep">
          Thanks — we will wire this to a real inbox later.
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="mt-10 space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-ink/70">Name</span>
            <input
              required
              name="name"
              className="w-full rounded-xl border border-ink/12 bg-white px-4 py-3 outline-none ring-signal/30 focus:ring-2"
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-ink/70">Email</span>
            <input
              required
              type="email"
              name="email"
              className="w-full rounded-xl border border-ink/12 bg-white px-4 py-3 outline-none ring-signal/30 focus:ring-2"
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-ink/70">Message</span>
            <textarea
              required
              name="message"
              rows={5}
              className="w-full rounded-xl border border-ink/12 bg-white px-4 py-3 outline-none ring-signal/30 focus:ring-2"
            />
          </label>
          <button
            type="submit"
            className="rounded-full bg-signal px-6 py-3 text-sm font-semibold text-white transition hover:bg-signal-deep"
          >
            Send message
          </button>
        </form>
      )}
    </section>
  )
}
