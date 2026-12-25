import { Stepper, StepperItem } from '@umstack/react'
import { col, Col, each, type Scene } from '../scene'

const orientations = ['horizontal', 'vertical'] as const

export default {
  react: () => (
    <Col>
      {orientations.map(orientation => (
        <Stepper key={orientation} label={orientation} orientation={orientation} defaultActiveStep="students">
          <StepperItem value="details" title="Details" description="Name and dates" />
          <StepperItem value="students" title="Students" />
          <StepperItem value="payment" title="Payment" error errorMessage="Card declined" />
          <StepperItem value="review" title="Review" disabled />
        </Stepper>
      ))}
    </Col>
  ),
  web: col(each(orientations, orientation => `
    <um-stepper label="${orientation}" orientation="${orientation}" default-active-step="students">
      <um-stepper-item value="details" title="Details" description="Name and dates"></um-stepper-item>
      <um-stepper-item value="students" title="Students"></um-stepper-item>
      <um-stepper-item value="payment" title="Payment" error error-message="Card declined"></um-stepper-item>
      <um-stepper-item value="review" title="Review" disabled></um-stepper-item>
    </um-stepper>`)),
  angular: async () => {
    const { UmStepper, UmStepperItem } = await import('@umstack/angular')
    return {
      imports: [UmStepper, UmStepperItem],
      template: col(each(orientations, orientation => `
        <um-stepper label="${orientation}" orientation="${orientation}" defaultActiveStep="students">
          <um-stepper-item value="details" title="Details" description="Name and dates"></um-stepper-item>
          <um-stepper-item value="students" title="Students"></um-stepper-item>
          <um-stepper-item value="payment" title="Payment" [error]="true" errorMessage="Card declined"></um-stepper-item>
          <um-stepper-item value="review" title="Review" [disabled]="true"></um-stepper-item>
        </um-stepper>`)),
    }
  },
} satisfies Scene
