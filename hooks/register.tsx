import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

import { kit } from './kit'

const PANE = 'vim-keys'
const TITLE = 'Vim'
const filter = atom({ plugin: 'vim-keys', key: 'filter' } as const, '')

// Checked against NvChad v2.5 lua/nvchad/mappings.lua. Leader = Space.
export const SHEET: [string, [string, string][]][] = [
  ['Modes and saving', [
    ['i', 'insert mode'],
    ['Esc', 'back to normal mode'],
    [':w', 'save'],
    [':q', 'quit'],
    [':wq', 'save and quit'],
    [':q!', 'quit, drop changes'],
  ]],
  ['Moving', [
    ['h j k l', 'left down up right'],
    ['w b', 'next / prev word'],
    ['gg G', 'top / bottom of file'],
    ['0 $', 'start / end of line'],
    ['Ctrl-d Ctrl-u', 'half page down / up'],
    ['%', 'jump to matching bracket'],
  ]],
  ['Editing', [
    ['dd', 'delete (cut) line'],
    ['yy', 'copy (yank) line'],
    ['p', 'paste after cursor'],
    ['u', 'undo'],
    ['Ctrl-r', 'redo'],
    ['.', 'repeat last change'],
    ['ciw', 'change inner word'],
    ['x', 'delete char'],
    ['v / V', 'visual char / line'],
  ]],
  ['Search', [
    ['/text', 'search for text'],
    ['n N', 'next / prev match'],
    ['*', 'search word under cursor'],
    [':%s/a/b/g', 'replace a with b'],
  ]],
  ['Files (NvChad)', [
    ['Space ff', 'find files'],
    ['Space fw', 'live grep'],
    ['Space fo', 'recent files'],
    ['Ctrl-n', 'file tree'],
    ['Tab', 'next buffer'],
    ['Shift-Tab', 'prev buffer'],
    ['Space x', 'close buffer'],
  ]],
  ['Windows', [
    ['Ctrl-h/j/k/l', 'move between splits'],
    [':vsp', 'vertical split'],
    [':sp', 'horizontal split'],
  ]],
  ['Terminal and help', [
    ['Space h', 'horizontal terminal'],
    ['Space v', 'vertical terminal'],
    ['Space ch', 'cheatsheet'],
    ['Space th', 'themes'],
  ]],
]

/** Sections with only the keys that hold the word; a section with none is left out. */
export function found(word: string): typeof SHEET {
  const w = word.trim().toLowerCase()
  return SHEET
    .map(([title, rows]): (typeof SHEET)[number] => [title, rows.filter(([key, what]) => `${key} ${what}`.toLowerCase().includes(w))])
    .filter(([, rows]) => rows.length > 0)
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'mod-vim',
      aliases: ['vim'],
      description: 'Vim: Neovim and NvChad key cheat sheet. Add a word to filter it',
      argumentHint: '[word]',
    })
    return next(e)
  })

  on('command.run', { command: 'mod-vim' }, async ($, e) => {
    const word = e.args.trim()
    const isOpen = (await $.ui.panes()).some(p => p.id === PANE)
    if (!word && isOpen) {
      await $.ui.close({ id: PANE })
      return { text: 'Vim closed.' }
    }
    await update($, filter, () => word)
    await $.ui.open({ id: PANE, title: TITLE, columns: 50 })
    return { text: word ? `Vim filtered by "${word}".` : 'Vim opened.' }
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const table = $.ui.resolve(e)
    const { Box, Text, Button, Input } = table
    const isTerminal = e.surface === 'terminal'
    const k = kit(table, e.surface)
    const word = await read($, filter)
    if (e.props.placement === 'widget') return k.glance([], word ? `Showing "${word}"` : 'Vim keys')
    const shown = found(word)
    return (
      <Box flexDirection="column" gap={k.gap}>
        <Box flexDirection="row" gap={isTerminal ? 1 : 'xs'}>
          <Input
            key="filter"
            placeholder="Find a key, such as buffer or save"
            submitLabel="Find"
            value={word}
            onSubmit={text => update($, filter, () => text.trim())}
          />
          {word !== '' && <Button key="clear" label="Show all" dimColor onPress={() => update($, filter, () => '')} />}
        </Box>
        {shown.length === 0 && k.empty(`No key matches "${word}".`)}
        {shown.map(([title, rows]) =>
          k.section(title, rows.length, rows.map(([key, what]) => (
            <Box key={`${title}-${key}`} flexDirection="row" gap={isTerminal ? 1 : 'sm'}>
              <Box width={isTerminal ? 14 : '35%'} flexShrink={0}>
                <Text weight="semibold" color="suggestion">{key}</Text>
              </Box>
              <Text wrap="wrap">{what}</Text>
            </Box>
          ))),
        )}
      </Box>
    )
  })
}
