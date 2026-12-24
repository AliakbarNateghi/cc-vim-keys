import { test, expect } from 'claude-code/testing'
import { SHEET, found } from '../hooks/register'

const PLUGIN = 'vim-keys'
const pane = (id: string, title: string) => ({
  plugin: PLUGIN, component: 'Pane', requestId: id, surface: 'terminal',
  props: { title, isFocused: false, bodyColumns: 60, placement: 'dock', scroll: { offset: 0, bodyRows: 40 }, view: {} },
}) as never

test('every key fits its column', async () => {
  for (const [, rows] of SHEET) for (const [key] of rows) expect(key.length <= 13).toBe(true)
})

test('filter keeps matching keys under their section', async () => {
  expect(found('grep')).toEqual([['Files (NvChad)', [['Space fw', 'live grep']]]])
  expect(found('TERMINAL').flatMap(([, rows]) => rows).length).toBe(2)
  expect(found('zzz')).toEqual([])
  expect(found('')).toEqual(SHEET)
})

test('the command filters the pane, and Show all clears it', async ($, on) => {
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('ui.panes', () => ({ value: [] }) as never)
  const { text } = await $.command.run({ command: 'mod-vim', args: 'grep' } as never)
  expect(text).toBe('Vim filtered by "grep".')
  const ui = await $.ui.mount(pane('vim-keys', 'Vim'))
  expect((await ui.find({ type: 'Text', text: /live grep/ })) !== undefined).toBe(true)
  expect(await ui.find({ type: 'Text', text: /^undo$/ })).toBe(undefined)
  await ui.press({ key: 'clear' })
  expect((await ui.find({ type: 'Text', text: /^undo$/ })) !== undefined).toBe(true)
  await ui.unmount()
})
