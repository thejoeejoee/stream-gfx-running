import { describe, it, expect, expectTypeOf } from 'vitest'
import type {
  CommandMessage,
  AckMessage,
  Message,
  StateFullCommand,
  Command,
} from '~/types/protocol'

describe('protocol types', () => {
  it('CommandMessage has type "command", id, and command fields', () => {
    const msg: CommandMessage = {
      type: 'command',
      id: 'test-id',
      command: { action: 'timer:reset' },
    }

    expect(msg.type).toBe('command')
    expect(msg.id).toBe('test-id')
    expect(msg.command).toEqual({ action: 'timer:reset' })
  })

  it('AckMessage has type "ack" and id field', () => {
    const msg: AckMessage = {
      type: 'ack',
      id: 'ack-id',
    }

    expect(msg.type).toBe('ack')
    expect(msg.id).toBe('ack-id')
  })

  it('two CommandMessages created with crypto.randomUUID have different ids', () => {
    const id1 = crypto.randomUUID()
    const id2 = crypto.randomUUID()

    expect(id1).not.toBe(id2)
    expect(id1).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
  })

  it('StateFullCommand contains all required fields', () => {
    const cmd: StateFullCommand = {
      action: 'state:full',
      runner: {
        name: 'John',
        nationality: 'CZ',
        age: 30,
        pictureUrl: 'https://example.com/pic.jpg',
      },
      runnerVisible: true,
      timer: {
        running: false,
        startedAt: null,
        frozenElapsed: 0,
      },
      ticker: {
        text: 'Hello',
        visible: true,
      },
    }

    expect(cmd.action).toBe('state:full')
    expect(cmd.runner.name).toBe('John')
    expect(cmd.timer.startedAt).toBeNull()
    expect(cmd.ticker.visible).toBe(true)
  })

  it('Message discriminated union resolves via type field', () => {
    expectTypeOf<Message>().toMatchTypeOf<CommandMessage | AckMessage>()

    const cmdMsg: Message = {
      type: 'command',
      id: '1',
      command: { action: 'timer:reset' },
    }
    const ackMsg: Message = { type: 'ack', id: '2' }

    expect(cmdMsg.type).toBe('command')
    expect(ackMsg.type).toBe('ack')
  })

  it('Command union includes all action types', () => {
    const actions: Command['action'][] = [
      'runner:update',
      'runner:visible',
      'timer:start',
      'timer:stop',
      'timer:reset',
      'ticker:update',
      'ticker:visible',
      'state:full',
    ]

    expect(actions).toHaveLength(8)
    expect(new Set(actions).size).toBe(8)
  })
})
