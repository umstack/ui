import { Carousel, CarouselSlide } from '@umstack/react'
import { col, Col, each, type Scene } from '../scene'

const slides = [
  { label: 'Open day', text: 'Meet the teachers on 12 September.' },
  { label: 'Library', text: 'The reading room is open until 22:00.' },
  { label: 'Sports week', text: 'Teams from six faculties compete.' },
]
const reactSlides = slides.map(({ label, text }) => <CarouselSlide key={label} label={label}>{text}</CarouselSlide>)
const slideMarkup = each(slides, ({ label, text }) => `<um-carousel-slide label="${label}">${text}</um-carousel-slide>`)

// Rotation shows its pause button; the long interval keeps the slide still for the screenshot.
export default {
  react: () => (
    <Col>
      <Carousel label="Campus news" slidesPerView={2} disableAnimation>{reactSlides}</Carousel>
      <Carousel label="Second slide" defaultIndex={1} autoplay autoplayInterval={600_000} disableAnimation>{reactSlides}</Carousel>
    </Col>
  ),
  web: col(
    `<um-carousel label="Campus news" slides-per-view="2" disable-animation>${slideMarkup}</um-carousel>`,
    `<um-carousel label="Second slide" index="1" autoplay autoplay-interval="600000" disable-animation>${slideMarkup}</um-carousel>`,
  ),
  angular: async () => {
    const { UmCarousel, UmCarouselSlide } = await import('@umstack/angular')
    return {
      imports: [UmCarousel, UmCarouselSlide],
      template: col(
        `<um-carousel label="Campus news" [slidesPerView]="2" [disableAnimation]="true">${slideMarkup}</um-carousel>`,
        `<um-carousel label="Second slide" [index]="1" [autoplay]="true" [autoplayInterval]="600000" [disableAnimation]="true">${slideMarkup}</um-carousel>`,
      ),
    }
  },
} satisfies Scene
