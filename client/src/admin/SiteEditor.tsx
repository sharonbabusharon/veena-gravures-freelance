import { EditorPage, ShapedTextArea, lines, useContentSection } from './content-editor'
import { Panel, TextArea, TextInput } from './ui'

export function SiteEditor() {
  const section = useContentSection('settings')
  const { draft, update } = section
  return (
    <EditorPage
      section={section}
      title="Company details"
      viewHref="/contact"
      intro="The company name, minimum order and contact details used across the website and in the emails sent to customers."
    >
      {draft && (
        <div className="grid items-start gap-6 xl:grid-cols-2">
          <div className="space-y-6">
            <Panel title="Company">
              <TextInput
                label="Company name"
                value={draft.brandName}
                onValue={(v) => update((d) => void (d.brandName = v))}
                hint="Shown in the header and footer, and in emails to customers."
              />
            </Panel>
            <Panel title="Minimum order">
              <TextInput
                label="Minimum order"
                value={draft.moq}
                onValue={(v) => update((d) => void (d.moq = v))}
                placeholder="For example: 10,000 pieces per design"
                optional
                hint="Shown at the top of every page, on product pages and beside the quotation form."
              />
              <p className="mt-4 border-l-2 border-ink/15 pl-3 text-[0.875rem] text-steel">
                The website will say: <span className="font-semibold text-ink">{draft.moq.trim() ? `Minimum order ${draft.moq.trim()}` : 'Minimum order quantities apply'}</span>
              </p>
            </Panel>
            <Panel title="Countries supplied">
              <ShapedTextArea
                label="Countries"
                hint="One per line. Listed on the About page."
                rows={6}
                value={draft.supplyDestinations}
                {...lines}
                onChange={(v) => update((d) => void (d.supplyDestinations = v))}
              />
            </Panel>
          </div>
          <Panel title="Contact details">
            <div className="space-y-5">
              <TextArea
                label="Address"
                rows={3}
                optional
                value={draft.contact.address}
                onValue={(v) => update((d) => void (d.contact.address = v))}
              />
              <div className="grid gap-5 sm:grid-cols-2">
                <TextInput label="Phone" type="tel" optional value={draft.contact.phone} onValue={(v) => update((d) => void (d.contact.phone = v))} />
                <TextInput
                  label="Email"
                  type="email"
                  optional
                  value={draft.contact.email}
                  onValue={(v) => update((d) => void (d.contact.email = v))}
                  hint="Shown to visitors. Enquiries are emailed to the address set on the server."
                />
              </div>
              <TextInput
                label="Office hours"
                optional
                placeholder="For example: Monday to Saturday, 9 am to 6 pm"
                value={draft.contact.hours}
                onValue={(v) => update((d) => void (d.contact.hours = v))}
              />
              <TextInput
                label="Map"
                optional
                value={draft.contact.mapEmbedUrl}
                onValue={(v) => update((d) => void (d.contact.mapEmbedUrl = v))}
                hint={
                  <>
                    In Google Maps, find the factory, choose Share, then Embed a map, and paste the address from inside <code>src="…"</code>.
                  </>
                }
              />
            </div>
          </Panel>
        </div>
      )}
    </EditorPage>
  )
}
