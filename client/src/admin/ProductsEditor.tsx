import { EditorPage, MasterDetail, ShapedTextArea, lines, paragraphs, useContentSection, useSelectedItem } from './content-editor'
import { Checkbox, Panel, TextArea, TextInput } from './ui'

export function ProductsEditor() {
  const section = useContentSection('products')
  const { draft, update } = section
  const [selected, select] = useSelectedItem(draft?.map((p) => p.slug) ?? [])
  const index = draft?.findIndex((p) => p.slug === selected) ?? -1
  const product = index >= 0 ? draft![index] : null

  return (
    <EditorPage
      section={section}
      title="Products"
      viewHref={product ? `/products/${product.slug}` : '/products'}
      intro="The seven packaging formats. Each has its own technical drawing on the website, so the formats themselves are fixed; their names and descriptions can be edited here."
    >
      {draft && (
        <MasterDetail label="Products" items={draft.map((p) => ({ id: p.slug, title: p.name, note: `/products/${p.slug}` }))} selected={selected} onSelect={select}>
          {product && (
            <div className="space-y-6">
              <Panel title="Name and summary">
                <div className="space-y-5">
                  <TextInput
                    label="Name"
                    value={product.name}
                    onValue={(v) => update((d) => void (d[index].name = v))}
                    hint="Also the choice customers pick on the quotation form."
                  />
                  <TextArea
                    label="Summary"
                    rows={2}
                    value={product.short}
                    onValue={(v) => update((d) => void (d[index].short = v))}
                    hint="One sentence, shown on the product cards."
                  />
                </div>
              </Panel>
              <Panel title="Product page">
                <div className="space-y-5">
                  <ShapedTextArea
                    label="Description"
                    rows={8}
                    hint="Leave a blank line between paragraphs."
                    value={product.description}
                    {...paragraphs}
                    onChange={(v) => update((d) => void (d[index].description = v))}
                  />
                  <ShapedTextArea
                    label="Typical uses"
                    rows={4}
                    hint="One per line."
                    value={product.uses}
                    {...lines}
                    onChange={(v) => update((d) => void (d[index].uses = v))}
                  />
                  <ShapedTextArea
                    label="Types offered"
                    rows={4}
                    hint="One per line, for formats that come in several types (such as shopping bags). Leave empty if none."
                    value={product.variants ?? []}
                    {...lines}
                    onChange={(v) =>
                      update((d) => {
                        if (v.length) d[index].variants = v
                        else delete d[index].variants
                      })
                    }
                  />
                </div>
              </Panel>
              <Panel title="Features">
                <div className="space-y-4">
                  <Checkbox
                    label="Stands on the shelf"
                    checked={product.standsUp}
                    onValue={(v) => update((d) => void (d[index].standsUp = v))}
                  />
                  <Checkbox
                    label="Can be closed again"
                    hint="For example with a zip."
                    checked={product.reclosable}
                    onValue={(v) => update((d) => void (d[index].reclosable = v))}
                  />
                </div>
              </Panel>
            </div>
          )}
        </MasterDetail>
      )}
    </EditorPage>
  )
}
