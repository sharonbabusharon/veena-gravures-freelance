import { EditorPage, useContentSection } from './content-editor'
import { Button, Panel, TextArea, TextInput } from './ui'

export function ProcessEditor() {
  const section = useContentSection('process')
  const { draft, update } = section
  return (
    <EditorPage
      section={section}
      title="Process"
      viewHref="/process"
      intro="The eight production stages, shown on the home page diagram and the Process page, and the glossary of printing terms. The diagram draws exactly eight stages, so stages can be reworded but not added or removed."
    >
      {draft && (
        <div className="space-y-6">
          <ol className="space-y-6">
            {draft.steps.map((step, i) => (
              <li key={i}>
                <Panel title={`Stage ${i + 1} of ${draft.steps.length}`}>
                  <div className="grid gap-5 lg:grid-cols-2">
                    <TextInput label="Title" value={step.title} onValue={(v) => update((d) => void (d.steps[i].title = v))} className="lg:col-span-2" />
                    <TextArea
                      label="Summary"
                      rows={3}
                      value={step.text}
                      onValue={(v) => update((d) => void (d.steps[i].text = v))}
                      hint="Shown on the home page and as the first line on the Process page."
                    />
                    <TextArea
                      label="Detail"
                      rows={3}
                      value={step.detail}
                      onValue={(v) => update((d) => void (d.steps[i].detail = v))}
                      hint="The fuller explanation on the Process page."
                    />
                    <TextArea
                      label="What it means for the customer"
                      rows={2}
                      value={step.forYou}
                      onValue={(v) => update((d) => void (d.steps[i].forYou = v))}
                      className="lg:col-span-2"
                    />
                  </div>
                </Panel>
              </li>
            ))}
          </ol>

          <Panel title="Glossary">
            <ul className="space-y-5">
              {draft.glossary.map((g, i) => (
                <li key={i} className="grid gap-3 border-b border-ink/8 pb-5 last:border-0 last:pb-0 sm:grid-cols-[14rem_minmax(0,1fr)_auto] sm:items-start">
                  <TextInput label="Term" value={g.term} onValue={(v) => update((d) => void (d.glossary[i].term = v))} />
                  <TextArea label="Meaning" rows={2} value={g.text} onValue={(v) => update((d) => void (d.glossary[i].text = v))} />
                  <Button size="sm" variant="ghost" className="sm:mt-7" onClick={() => update((d) => void d.glossary.splice(i, 1))} aria-label={`Remove ${g.term || 'this term'}`}>
                    Remove
                  </Button>
                </li>
              ))}
            </ul>
            <Button size="sm" className="mt-5" onClick={() => update((d) => void d.glossary.push({ term: '', text: '' }))}>
              Add a term
            </Button>
          </Panel>
        </div>
      )}
    </EditorPage>
  )
}
