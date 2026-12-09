import { ButtonLink, PageHeader } from './ui'

export function AdminNotFound() {
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Admin" title="This page does not exist." />
      <p className="text-steel">The address may be mistyped, or the page may have moved.</p>
      <ButtonLink to="/admin" variant="primary">
        Go to enquiries
      </ButtonLink>
    </div>
  )
}
