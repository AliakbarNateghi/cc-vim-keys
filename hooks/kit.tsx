// Shared look of every /mod-… panel. Each mod carries its own copy.
import type { ElementTable } from 'claude-code'

/** The states every panel uses. */
export type State = 'needs' | 'new' | 'working' | 'idle' | 'done' | 'failed' | 'stopped'

export const STATES: Record<State, { mark: string; color: string; word: string }> = {
  needs: { mark: '!', color: 'warning', word: 'needs you' },
  new: { mark: '◆', color: 'suggestion', word: 'unread' },
  working: { mark: '●', color: 'success', word: 'working' },
  idle: { mark: '○', color: 'inactive', word: 'idle' },
  done: { mark: '✓', color: 'inactive', word: 'done' },
  failed: { mark: '✗', color: 'error', word: 'failed' },
  stopped: { mark: '■', color: 'inactive', word: 'stopped' },
}

export function span(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000))
  if (s < 60) return `${s}s`
  if (s < 3600) return `${Math.floor(s / 60)}m`
  if (s < 86400) return `${Math.floor(s / 3600)}h`
  return `${Math.floor(s / 86400)}d`
}

export type Tile = { key: string; count: number; label: string; state: State }
export type Row = {
  key: string
  state: State
  title: string
  /** Replaces the state's own word at the right edge. */
  word?: string
  /** Age, run time or model, after the word. */
  right?: string
  caption?: string
  /** Replaces the state's mark, such as with a spinner's frame. */
  mark?: string
  isOpen?: boolean
  onPress?: () => unknown
  /** Shown under the row while it is open. */
  detail?: unknown
}

export function kit(table: ElementTable, surface: string) {
  const { Box, Text, Button } = table
  const isTerminal = surface === 'terminal'

  // Counts at the top. A press shows only that group; a second press shows all.
  const tiles = (list: Tile[], picked: string, onPick: (key: string) => unknown) => (
    <Box flexDirection="row" gap={isTerminal ? 2 : 'sm'} flexWrap={isTerminal ? 'wrap' : 'nowrap'}>
      {list.map(t => {
        const isOn = picked === t.key
        const { mark, color } = STATES[t.state]
        const ink = t.count > 0 ? color : 'inactive'
        const press = () => void onPick(isOn ? '' : t.key)
        if (isTerminal)
          return (
            <Button key={`tile-${t.key}`} plain dimColor={t.count === 0} onPress={press}>
              <Text color={ink} weight={isOn ? 'bold' : 'regular'} underline={isOn}>
                {`${mark} ${t.count} ${t.label}`}
              </Text>
            </Button>
          )
        return (
          <Box key={`cell-${t.key}`} flexGrow={1} flexShrink={1} width={`${Math.floor(100 / list.length)}%`}>
            <Button key={`tile-${t.key}`} plain label={`${t.count} ${t.label}`} onPress={press}>
              <Box
                flexDirection="column"
                paddingX="sm"
                paddingY="xs"
                borderStyle="round"
                borderColor={isOn || (t.state === 'needs' && t.count > 0) ? color : 'promptBorder'}
              >
                <Text size="title" weight="bold" color={ink} tabular>
                  {String(t.count)}
                </Text>
                <Text size="caption" weight={isOn ? 'semibold' : 'regular'} dimColor={!isOn} wrap="truncate-end">
                  {t.label}
                </Text>
              </Box>
            </Button>
          </Box>
        )
      })}
    </Box>
  )

  const row = (r: Row) => {
    const look = STATES[r.state]
    const isLoud = r.state === 'needs' || r.state === 'failed'
    const isQuiet = r.state === 'idle' || r.state === 'done' || r.state === 'stopped'
    const face = (
      <Box flexDirection="row" justifyContent="space-between" gap={isTerminal ? 1 : 'sm'}>
        <Box flexDirection="row" gap={isTerminal ? 1 : 'xs'} flexShrink={1}>
          <Text color={look.color} weight="bold">
            {r.mark ?? look.mark}
          </Text>
          <Box flexDirection="column" flexShrink={1}>
            <Text weight={isQuiet ? 'regular' : 'semibold'} wrap="truncate-end">
              {r.title}
            </Text>
            {r.caption ? (
              <Text size="caption" dimColor wrap="truncate-end">
                {r.caption}
              </Text>
            ) : null}
          </Box>
        </Box>
        <Box flexDirection="row" gap={isTerminal ? 1 : 'xs'} flexShrink={0}>
          <Text color={look.color} weight={isLoud ? 'semibold' : 'regular'}>
            {r.word ?? look.word}
          </Text>
          {r.right ? (
            <Text dimColor tabular>
              {r.right}
            </Text>
          ) : null}
          {r.onPress ? <Text dimColor>{r.isOpen ? '▾' : '▸'}</Text> : null}
        </Box>
      </Box>
    )
    return (
      <Box key={`row-${r.key}`} flexDirection="column" gap={isTerminal ? 0 : 'xs'}>
        {r.onPress ? (
          <Button key={`open-${r.key}`} plain label={`${r.title}, ${r.word ?? look.word}`} onPress={() => void r.onPress?.()}>
            {face}
          </Button>
        ) : (
          face
        )}
        {r.isOpen && r.detail ? (
          <Box flexDirection="column" gap={isTerminal ? 0 : 'xs'} paddingLeft={2}>
            {r.detail as never}
          </Box>
        ) : null}
      </Box>
    )
  }

  // A titled group. `loud` puts it in a coloured frame: only for what needs the person.
  const section = (title: string, count: number | undefined, body: unknown, loud = false) => (
    <Box
      flexDirection="column"
      gap={isTerminal ? 0 : 'sm'}
      {...(loud ? { borderStyle: 'round', borderColor: 'warning', paddingX: isTerminal ? 1 : ('sm' as const), paddingY: isTerminal ? 0 : ('xs' as const) } : {})}
    >
      <Box flexDirection="row" gap={isTerminal ? 1 : 'xs'}>
        <Text weight="bold" size="heading" color={loud ? 'warning' : undefined}>
          {title}
        </Text>
        {count !== undefined && <Text dimColor tabular>{String(count)}</Text>}
      </Box>
      {body as never}
    </Box>
  )

  const empty = (text: string) => <Text dimColor wrap="wrap">{text}</Text>

  // What went wrong, then the program's own words.
  const problem = (what: string, why: string) => (
    <Box flexDirection="column">
      <Text color="error" weight="semibold" wrap="wrap">{`✗ ${what}`}</Text>
      <Text dimColor wrap="wrap" maxLines={3}>
        {why}
      </Text>
    </Box>
  )

  // Always last: how fresh the panel is, and one button that refreshes it.
  const footer = (fresh: string, onRefresh: () => unknown) => (
    <Box flexDirection="row" justifyContent="space-between" alignItems="center" gap={isTerminal ? 1 : 'sm'}>
      <Text size="caption" dimColor>
        {fresh}
      </Text>
      <Button key="refresh" label="Refresh" hotkey="r" onPress={() => void onRefresh()} />
    </Box>
  )

  // The minimized panel: only groups that hold something, the loudest first.
  const glance = (list: Tile[], calm: string) => {
    const some = list.filter(t => t.count > 0)
    return (
      <Box flexDirection="column">
        {some.length === 0 && <Text dimColor>{calm}</Text>}
        {some.map(t => (
          <Text color={STATES[t.state].color} weight={t.state === 'needs' ? 'bold' : 'regular'}>
            {`${STATES[t.state].mark} ${t.count} ${t.label}`}
          </Text>
        ))}
      </Box>
    )
  }

  return { tiles, row, section, empty, problem, footer, glance, gap: isTerminal ? 1 : ('md' as const) }
}
