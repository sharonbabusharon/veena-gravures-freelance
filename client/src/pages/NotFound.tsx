import { ButtonLink } from '../components/ui/ButtonLink'
import { PageIntro } from '../components/ui/PageIntro'

export default function NotFound() {
  return (
    <div className="pb-28">
      <PageIntro
        label="Page not found"
        title={['This page is', 'out of register.']}
        lede="The address may have changed, or the page no longer exists."
      >
        <ButtonLink to="/" variant="outline" className="mt-10">
          Back to the home page
        </ButtonLink>
      </PageIntro>
    </div>
  )
}
