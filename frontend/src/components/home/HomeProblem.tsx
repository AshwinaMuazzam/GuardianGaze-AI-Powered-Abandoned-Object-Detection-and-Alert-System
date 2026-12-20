import { SectionHeading } from './SectionHeading'

export function HomeProblem() {
  return (
    <div className="gg-section gg-pad-default">
      <div className="gg-container gg-grid-container">
        <div className="gg-row">
          <div className="gg-xl-5 gg-item gg-no-margin">
            <div className="gg-section-title__hrtitle">
              <SectionHeading subtitle="The problem">Watching Isn't Noticing</SectionHeading>
            </div>
          </div>
          <div className="gg-xl-7 gg-item gg-no-margin">
            <div className="gg-text-block mt-10 xl:mt-0">
              <p className="gg-t-large" data-anim="up">
                Universities, airports, hospitals, and malls already run dozens of CCTV feeds. But no
                operator can watch every screen at once — and an unattended bag can sit unnoticed for
                critical minutes.
              </p>
              <p className="gg-t-large" data-anim="up">
                Recorded footage explains what happened after the fact. It doesn't raise a hand while
                it's happening.
              </p>
              <p className="gg-t-large" data-anim="up">
                GuardianGaze watches every feed for you. It detects people and portable objects, tracks
                who brought what, and alerts your team the moment something is left behind longer than
                you allow.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
