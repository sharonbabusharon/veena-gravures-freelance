import { useState } from 'react'
import { SLUG_PATTERN, slugify, type Article, type ArticleBlock } from '../../../shared/content'
import { EditorPage, ItemControls, MasterDetail, ShapedTextArea, moveItem, useContentSection, useSelectedItem } from './content-editor'
import { Button, Checkbox, ConfirmDialog, Panel, TextArea, TextInput } from './ui'

/** `_new` until first saved: its web address follows the title unless typed in. */
type Draft = Article & { _new?: boolean; _slugTyped?: boolean }

// The article text is edited as plain text: paragraphs separated by a blank
// line, and a line starting with "## " for a subheading.
const body = {
  format: (blocks: ArticleBlock[]) => blocks.map((b) => (b.kind === 'heading' ? `## ${b.text}` : b.text)).join('\n\n'),
  parse: (text: string): ArticleBlock[] =>
    text
      .split(/\n\s*\n/)
      .map((chunk) => chunk.trim())
      .filter(Boolean)
      .map((chunk) =>
        chunk.startsWith('## ')
          ? { kind: 'heading' as const, text: chunk.slice(3).replace(/\s*\n\s*/g, ' ').trim() }
          : { kind: 'paragraph' as const, text: chunk.replace(/\s*\n\s*/g, ' ') },
      ),
}

function uniqueSlug(base: string, taken: string[]) {
  const root = slugify(base) || 'new-article'
  let slug = root
  for (let n = 2; taken.includes(slug); n++) slug = `${root}-${n}`
  return slug
}

export function ArticlesEditor() {
  const section = useContentSection('articles')
  const { draft, update } = section
  const list = (draft ?? []) as Draft[]
  const [selected, select] = useSelectedItem(list.map((_, i) => String(i)))
  const [removing, setRemoving] = useState(false)
  const index = selected === null ? -1 : Number(selected)
  const article = index >= 0 ? list[index] : null
  const others = list.filter((_, i) => i !== index).map((a) => a.slug)

  function add() {
    update((d) => {
      d.unshift({ slug: uniqueSlug('new-article', d.map((a) => a.slug)), title: '', excerpt: '', topic: '', body: [], published: false, _new: true } as Draft)
    })
    select('0')
  }

  const slugError = article && !SLUG_PATTERN.test(article.slug)
    ? 'Use only lower-case letters, numbers and hyphens.'
    : article && others.includes(article.slug)
      ? 'Another article already uses this address.'
      : undefined

  return (
    <EditorPage
      section={section}
      title="Insights"
      viewHref={article && !article._new && article.published !== false ? `/insights/${article.slug}` : '/insights'}
      intro="Articles for the Insights section, in the order shown. The first three also appear on the home page. New articles start as drafts and appear on the website once marked to show."
    >
      {draft && (
        <MasterDetail
          label="Articles"
          items={list.map((a, n) => ({ id: String(n), title: a.title, note: a.topic, badge: a.published === false ? 'Draft' : undefined }))}
          selected={selected}
          onSelect={select}
          actions={
            <Button size="sm" className="w-full" onClick={add}>
              New article
            </Button>
          }
        >
          {article && (
            <div className="space-y-6">
              <ItemControls
                index={index}
                count={list.length}
                removeLabel="Delete article"
                onRemove={() => setRemoving(true)}
                onMove={(to) => {
                  update((d) => moveItem(d, index, to))
                  select(String(to))
                }}
              />
              <Panel title="Publishing">
                <Checkbox
                  label="Show on the website"
                  hint={article.published === false ? 'Draft: only visible here.' : 'Visible on the Insights page.'}
                  checked={article.published !== false}
                  onValue={(v) => update((d) => void (d[index].published = v))}
                />
              </Panel>
              <Panel title="Article">
                <div className="space-y-5">
                  <TextInput
                    label="Title"
                    value={article.title}
                    onValue={(v) =>
                      update((d) => {
                        const a = d[index] as Draft
                        a.title = v
                        if (a._new && !a._slugTyped) a.slug = uniqueSlug(v, others)
                      })
                    }
                  />
                  <TextInput
                    label="Web address"
                    value={article.slug}
                    error={slugError}
                    onValue={(v) =>
                      update((d) => {
                        const a = d[index] as Draft
                        a.slug = v.toLowerCase().replace(/\s+/g, '-')
                        a._slugTyped = true
                      })
                    }
                    hint={
                      article._new
                        ? `The article will be at /insights/${article.slug || '…'}`
                        : `At /insights/${article.slug}. Changing it breaks links that people have already shared.`
                    }
                  />
                  <div className="grid gap-5 sm:grid-cols-[12rem_minmax(0,1fr)]">
                    <TextInput label="Topic" value={article.topic} placeholder="For example: Printing" onValue={(v) => update((d) => void (d[index].topic = v))} />
                    <TextArea
                      label="Summary"
                      rows={2}
                      value={article.excerpt}
                      onValue={(v) => update((d) => void (d[index].excerpt = v))}
                      hint="One or two sentences, shown in the list of articles."
                    />
                  </div>
                  <ShapedTextArea
                    label="Text"
                    rows={16}
                    value={article.body}
                    {...body}
                    onChange={(v) => update((d) => void (d[index].body = v))}
                    hint={
                      <>
                        Leave a blank line between paragraphs. Start a line with <code className="bg-film px-1">## </code> to make it a subheading.
                      </>
                    }
                  />
                </div>
              </Panel>
            </div>
          )}
        </MasterDetail>
      )}
      <ConfirmDialog
        open={removing}
        title={`Delete ${article?.title ? `“${article.title}”` : 'this article'}?`}
        confirmLabel="Delete"
        onConfirm={() => {
          update((d) => void d.splice(index, 1))
          select(String(Math.max(0, index - 1)))
          setRemoving(false)
        }}
        onCancel={() => setRemoving(false)}
      >
        It will be removed from the website when you save. Until then, Discard brings it back. To take it off the website but keep it, untick Show on the website instead.
      </ConfirmDialog>
    </EditorPage>
  )
}
