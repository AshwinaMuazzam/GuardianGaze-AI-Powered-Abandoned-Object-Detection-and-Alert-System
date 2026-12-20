import { useState } from 'react'
import { HomeCapabilities } from '../components/home/HomeCapabilities'
import { HomeHero } from '../components/home/HomeHero'
import { HomeMarquee } from '../components/home/HomeMarquee'
import { HomePipeline } from '../components/home/HomePipeline'
import { HomeProblem } from '../components/home/HomeProblem'
import { HomeSteps } from '../components/home/HomeSteps'
import { WorkflowModal } from '../components/home/WorkflowModal'

export function HomePage() {
  const [workflowOpen, setWorkflowOpen] = useState(false)
  const showWorkflow = () => setWorkflowOpen(true)

  return (
    <>
      <HomeHero onShowWorkflow={showWorkflow} />
      <HomeMarquee />
      <HomeProblem />
      <HomeCapabilities onShowWorkflow={showWorkflow} />
      <HomeSteps />
      <HomePipeline />
      <WorkflowModal open={workflowOpen} onClose={() => setWorkflowOpen(false)} />
    </>
  )
}
