import { App } from './App'
import { AuthGate } from './AuthGate'

export { loadLearningCurve } from './App'

export default function Dashboard() {
  return (
    <AuthGate>
      <App />
    </AuthGate>
  )
}
