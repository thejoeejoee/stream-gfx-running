import type { Ref } from 'vue'
import type { AckMessage, Command, CommandMessage, Message } from '~/types/protocol'

type ConnectionState = 'idle' | 'connecting' | 'connected' | 'disconnected'
type PendingAck = { command: Command; sentAt: number }
type CommandHandler = (command: Command, messageId: string, peerId: string) => void
type AckHandler = (messageId: string) => void
type PeerJoinHandler = (peerId: string) => void
type SendMsg = (
  data: Message,
  targetPeers?: string | string[] | null,
  metadata?: unknown,
  onProgress?: (percent: number, peerId: string) => void,
) => Promise<void>
type RoomLike = {
  makeAction<T>(actionId: string): [SendAction<T>, ReceiveAction<T>, ...unknown[]]
  onPeerJoin(callback: (peerId: string) => void): void
  onPeerLeave(callback: (peerId: string) => void): void
  leave(): void
}
type SendAction<T> = (
  data: T,
  targetPeers?: string | string[] | null,
  metadata?: unknown,
  onProgress?: (percent: number, peerId: string) => void,
) => Promise<void>
type ReceiveAction<T> = (callback: (data: T, peerId: string) => void) => void
type JoinRoom = (config: { appId: string }, roomId: string) => RoomLike

type UseRoomResult = {
  connectionState: Ref<ConnectionState>
  sendCommand: (command: Command) => string
  onCommand: (handler: CommandHandler) => void
  sendAck: (messageId: string) => void
  onAck: (handler: AckHandler) => void
  pendingAcks: Ref<Map<string, PendingAck>>
  leave: () => void
  onPeerJoin: (handler: PeerJoinHandler) => void
}

export function useRoom(roomId: string): UseRoomResult {
  const connectionState = ref<ConnectionState>(roomId ? 'connecting' : 'idle')
  const pendingAcks = ref(new Map<string, PendingAck>())

  const commandHandlers = new Set<CommandHandler>()
  const ackHandlers = new Set<AckHandler>()
  const peerJoinHandlers = new Set<PeerJoinHandler>()
  const activePeerIds = new Set<string>()

  let room: RoomLike | null = null
  let sendMsg: SendMsg | null = null
  let connectedPeerCount = 0
  let initialized = false
  let left = false

  const notifyPeerJoin = (peerId: string) => {
    peerJoinHandlers.forEach((handler) => {
      handler(peerId)
    })
  }

  const requireSendMsg = (): SendMsg => {
    if (!sendMsg) {
      throw new Error('[useRoom] Room not ready')
    }

    return sendMsg
  }

  const cleanupRoom = () => {
    room?.leave()
    room = null
    sendMsg = null
    connectedPeerCount = 0
    activePeerIds.clear()
    pendingAcks.value.clear()
    connectionState.value = 'idle'
  }

  const initializeRoom = async () => {
    if (!import.meta.client || initialized || left || !roomId) {
      return
    }

    initialized = true

    const trysteroModule = (await import('trystero')) as { joinRoom: JoinRoom }

    if (left) {
      initialized = false
      return
    }

    room = trysteroModule.joinRoom({ appId: 'gfx-running' }, roomId)

    const [send, onMsg] = room.makeAction<Message>('msg')
    sendMsg = send

    onMsg((data: Message, peerId: string) => {
      if (data.type === 'command') {
        commandHandlers.forEach((handler) => {
          handler(data.command, data.id, peerId)
        })
      } else if (data.type === 'ack') {
        pendingAcks.value.delete(data.id)
        ackHandlers.forEach((handler) => {
          handler(data.id)
        })
      }
    })

    room.onPeerJoin((peerId: string) => {
      if (!activePeerIds.has(peerId)) {
        activePeerIds.add(peerId)
        connectedPeerCount += 1
      }

      connectionState.value = 'connected'

      if (connectedPeerCount > 1) {
        console.warn('[useRoom] Multiple peers detected — designed for 1:1 connection')
      }

      notifyPeerJoin(peerId)
    })

    room.onPeerLeave((peerId: string) => {
      if (activePeerIds.delete(peerId)) {
        connectedPeerCount = Math.max(0, connectedPeerCount - 1)
      }

      connectionState.value = 'disconnected'
    })
  }

  function sendCommand(command: Command): string {
    const id = crypto.randomUUID()
    const msg: CommandMessage = { type: 'command', id, command }

    void requireSendMsg()(msg)

    pendingAcks.value.set(id, { command, sentAt: Date.now() })

    setTimeout(() => {
      if (pendingAcks.value.has(id)) {
        console.warn(`[useRoom] ACK timeout for message ${id}`)
      }
    }, 5000)

    return id
  }

  function onCommand(handler: CommandHandler): void {
    commandHandlers.add(handler)
  }

  function sendAck(messageId: string): void {
    const msg: AckMessage = { type: 'ack', id: messageId }
    void requireSendMsg()(msg)
  }

  function onAck(handler: AckHandler): void {
    ackHandlers.add(handler)
  }

  function leave(): void {
    left = true
    cleanupRoom()
  }

  function onPeerJoin(handler: PeerJoinHandler): void {
    peerJoinHandlers.add(handler)

    activePeerIds.forEach((peerId) => {
      handler(peerId)
    })
  }

  onMounted(() => {
    void initializeRoom()
  })

  onUnmounted(() => {
    leave()
  })

  return {
    connectionState,
    sendCommand,
    onCommand,
    sendAck,
    onAck,
    pendingAcks,
    leave,
    onPeerJoin,
  }
}
