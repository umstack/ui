import { SurveyGrid } from '@umstack/react'
import { Col, col, type Scene } from '../scene'

const scale = [
  { value: '1', label: 'Disagree' },
  { value: '2', label: 'Neutral' },
  { value: '3', label: 'Agree' },
]
const questions = [
  { id: 'clarity', label: 'Goals were clear' },
  { id: 'pace', label: 'Pace felt right' },
]

export default {
  react: () => (
    <Col>
      <SurveyGrid name="survey" label="Course feedback" questions={questions} scale={scale} defaultValue={{ clarity: '3', pace: '2' }} required />
    </Col>
  ),
  web: col(
    `<um-survey-grid name="survey" label="Course feedback" questions='${JSON.stringify(questions)}' scale='${JSON.stringify(scale)}' default-value='{"clarity":"3","pace":"2"}' required></um-survey-grid>`,
  ),
} satisfies Scene
