import { useState } from 'react'
import { slugify, type Industry } from '../../../shared/content'
import { products } from '../content/site'
import { EditorPage, ItemControls, MasterDetail, moveItem, useContentSection, useSelectedItem } from './content-editor'
import { Button, Checkbox, ConfirmDialog, Panel, TextArea, TextInput } from './ui'

/** Not yet saved, so its web address still follows its name. */
type Draft = Industry & { _new?: boolean }

function uniqueSlug(base: string, taken: string[]) {
  const root = slugify(base) || 'industry'
  let slug = root
  for (let n = 2; taken.includes(slug); n++) slug = `${root}-${n}`
  return slug
}

export function IndustriesEditor() {
  const section = useContentSection('industries')
  const { draft, update } = section
  const list = (draft ?? []) as Draft[]
  const [selected, select] = useSelectedItem(list.map((_, i) => String(i)))
  const [removing, setRemoving] = useState(false)
  const index = selected === null ? -1 : Number(selected)
  const industry = index >= 0 ? list[index] : null

  function add() {
    update((d) => {
      const taken = d.map((i) => i.slug)
      d.push({ slug: uniqueSlug('new-industry', taken), name: '', examples: '', text: '', formats: [], _new: true } as Draft)
    })
    select(String(list.length))
  }

  return (
    <EditorPage
      section={section}
      title="Industries"
      viewHref={industry && !industry._new ? `/industries#${industry.slug}` : '/industries'}
      intro="The sectors listed on the home page and the Industries page, in the order shown. Each links to the packaging formats it typically uses."
    >
      {draft && (
        <MasterDetail
          label="Industries"
          items={list.map((i, n) => ({ id: String(n), title: i.name, note: i.examples, badge: i._new ? 'New' : undefined }))}
          selected={selected}
          onSelect={select}
          actions={
            <Button size="sm" className="w-full" onClick={add}>
              Add an industry
            </Button>
          }
        >
          {industry && (
            <div className="space-y-6">
              <ItemControls
                index={index}
                count={list.length}
                removeLabel="Remove industry"
                onRemove={() => setRemoving(true)}
                onMove={(to) => {
                  update((d) => moveItem(d, index, to))
                  select(String(to))
                }}
              />
              <Panel title="Industry">
                <div className="space-y-5">
                  <TextInput
                    label="Name"
                    value={industry.name}
                    onValue={(v) =>
                      update((d) => {
                        const item = d[index] as Draft
                        item.name = v
                        if (item._new) item.slug = uniqueSlug(v || 'new-industry', d.filter((_, i) => i !== index).map((i) => i.slug))
                      })
                    }
                    hint={
                      industry._new
                        ? `Its section will be at /industries#${industry.slug}`
                        : `Its section is at /industries#${industry.slug}. The address stays the same if the name changes.`
                    }
                  />
                  <TextInput
                    label="Examples"
                    value={industry.examples}
                    onValue={(v) => update((d) => void (d[index].examples = v))}
                    placeholder="For example: Snacks, staples, ready mixes"
                    hint="A short list of products, shown under the name."
                  />
                  <TextArea label="Description" rows={4} value={industry.text} onValue={(v) => update((d) => void (d[index].text = v))} />
                </div>
              </Panel>
              <Panel title="Formats used">
                <p className="mb-4 text-[0.875rem] text-steel">Shown as links on the Industries page, and on each product page.</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  {products.map((p) => (
                    <Checkbox
                      key={p.slug}
                      label={p.name}
                      checked={industry.formats.includes(p.slug)}
                      onValue={(on) =>
                        update((d) => {
                          const formats = d[index].formats.filter((f) => f !== p.slug)
                          // Keep the formats in the same order as the product range.
                          if (on) formats.push(p.slug)
                          d[index].formats = products.map((x) => x.slug).filter((s) => formats.includes(s))
                        })
                      }
                    />
                  ))}
                </div>
              </Panel>
            </div>
          )}
        </MasterDetail>
      )}
      <ConfirmDialog
        open={removing}
        title={`Remove ${industry?.name || 'this industry'}?`}
        confirmLabel="Remove"
        onConfirm={() => {
          update((d) => void d.splice(index, 1))
          select(String(Math.max(0, index - 1)))
          setRemoving(false)
        }}
        onCancel={() => setRemoving(false)}
      >
        It will disappear from the website when you save. Until then, Discard brings it back.
      </ConfirmDialog>
    </EditorPage>
  )
}
