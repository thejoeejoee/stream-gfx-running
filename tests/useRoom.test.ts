import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { defineComponent, nextTick } from 'vue'
import { useRoom } from '~/composables/useRoom'

const mockLeave = vi.fn()
const mockOnPeerJoin = vi.fn()
const mockOnPeerLeave = vi.fn()
const mockSendMsg = vi.fn().mockResolvedValue(undefined)

let capturedOnMsg: ((data: any, peerId: string) => void) | null = null

const mockMakeAction = vi.fn().mockImplementation(() => {
  return [mockSendMsg, (cb: any) => { capturedOnMsg = cb }]
})

const mockRoom = {
  makeAction: mockMakeAction,
  onPeerJoin: mockOnPeerJoin,
  onPeerLeave: mockOnPeerLeave,
  leave: mockLeave,
}

const mockJoinRoom = vi.fn().mockReturnValue(mockRoom)

vi.mock('trystero', () => ({
  joinRoom: (...args: any[]) => mockJoinRoom(...args),
}))

function mountComposable(roomId: string) {
  let result: ReturnType<typeof useRoom>
  const wrapper = mount(defineComponent({
    setup() {
      result = useRoom(roomId)
      return () => null
    },
  }))
  return { wrapper, get result() { return result! } }
}

describe('useRoom', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    capturedOnMsg = null
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('starts in "connecting" state', () => {
    const { result, wrapper } = mountComposable('room-1')

    expect(result.connectionState.value).toBe('connecting')
    wrapper.unmount()
  })

  it('sendCommand wraps command in CommandMessage envelope', async () => {
    const { result, wrapper } = mountComposable('room-1')
    await flushPromises()

    const command = { action: 'timer:reset' as const }
    result.sendCommand(command)

    expect(mockSendMsg).toHaveBeenCalledWith({
      type: 'command',
      id: expect.any(String),
      command,
    })

    wrapper.unmount()
  })

  it('sendCommand adds to pendingAcks', async () => {
    const { result, wrapper } = mountComposable('room-1')
    await flushPromises()

    result.sendCommand({ action: 'timer:reset' })

    expect(result.pendingAcks.value.size).toBe(1)

    wrapper.unmount()
  })

  it('onCommand handler called with command, messageId, and peerId', async () => {
    const { result, wrapper } = mountComposable('room-1')
    await flushPromises()

    const handler = vi.fn()
    result.onCommand(handler)

    const incomingCommand = { action: 'timer:start', startedAt: 1000 }
    capturedOnMsg!(
      { type: 'command', id: 'msg-42', command: incomingCommand },
      'peer-abc',
    )

    expect(handler).toHaveBeenCalledWith(incomingCommand, 'msg-42', 'peer-abc')

    wrapper.unmount()
  })

  it('ack flow removes from pendingAcks', async () => {
    const { result, wrapper } = mountComposable('room-1')
    await flushPromises()

    const msgId = result.sendCommand({ action: 'timer:reset' })
    expect(result.pendingAcks.value.size).toBe(1)

    capturedOnMsg!({ type: 'ack', id: msgId }, 'peer-abc')

    expect(result.pendingAcks.value.size).toBe(0)

    wrapper.unmount()
  })

  it('ACK timeout emits console.warn after 5s', async () => {
    vi.useFakeTimers()
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})

    const { result, wrapper } = mountComposable('room-1')
    await flushPromises()

    const msgId = result.sendCommand({ action: 'timer:reset' })

    vi.advanceTimersByTime(5100)

    expect(warnSpy).toHaveBeenCalledWith(`[useRoom] ACK timeout for message ${msgId}`)

    wrapper.unmount()
  })

  it('warns when multiple peers join', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})

    const { wrapper } = mountComposable('room-1')
    await flushPromises()

    const onPeerJoinCb = mockOnPeerJoin.mock.calls[0][0]
    onPeerJoinCb('peer-1')
    onPeerJoinCb('peer-2')
    await nextTick()

    expect(warnSpy).toHaveBeenCalledWith('[useRoom] Multiple peers detected — designed for 1:1 connection')

    wrapper.unmount()
  })

  it('leave() calls room.leave()', async () => {
    const { result, wrapper } = mountComposable('room-1')
    await flushPromises()

    result.leave()

    expect(mockLeave).toHaveBeenCalled()

    wrapper.unmount()
  })

  it('connectionState is "idle" after leave()', async () => {
    const { result, wrapper } = mountComposable('room-1')
    await flushPromises()

    result.leave()

    expect(result.connectionState.value).toBe('idle')

    wrapper.unmount()
  })

  it('onPeerJoin handler called when peer joins', async () => {
    const { result, wrapper } = mountComposable('room-1')
    await flushPromises()

    const handler = vi.fn()
    result.onPeerJoin(handler)

    const onPeerJoinCb = mockOnPeerJoin.mock.calls[0][0]
    onPeerJoinCb('peer-123')
    await nextTick()

    expect(handler).toHaveBeenCalledWith('peer-123')

    wrapper.unmount()
  })
})
