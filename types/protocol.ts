/**
 * WebRTC Control Channel Message Protocol
 *
 * All messages flow through a single Trystero action as a discriminated union.
 * Commands flow from control → gfx, Acks flow back from gfx → control.
 */

// ============================================================================
// Command Action Types (discriminant field: 'action')
// ============================================================================

export type RunnerUpdateCommand = {
  action: 'runner:update';
  name?: string;
  nationality?: string;
  age?: number;
  pictureUrl?: string;
};

export type RunnerVisibleCommand = {
  action: 'runner:visible';
  visible: boolean;
};

export type TimerStartCommand = {
  action: 'timer:start';
  startedAt: number; // absolute epoch ms (Date.now())
};

export type TimerStopCommand = {
  action: 'timer:stop';
  elapsed: number; // frozen elapsed ms at time of stop
};

export type TimerResetCommand = {
  action: 'timer:reset';
};

export type TickerUpdateCommand = {
  action: 'ticker:update';
  text: string;
};

export type TickerVisibleCommand = {
  action: 'ticker:visible';
  visible: boolean;
};

export type StateFullCommand = {
  action: 'state:full';
  runner: {
    name: string;
    nationality: string;
    age: number;
    pictureUrl: string;
  };
  runnerVisible: boolean;
  timer: {
    running: boolean;
    startedAt: number | null;
    frozenElapsed: number;
  };
  ticker: {
    text: string;
    visible: boolean;
  };
};

// ============================================================================
// Command Union (discriminated by 'action' field)
// ============================================================================

export type Command =
  | RunnerUpdateCommand
  | RunnerVisibleCommand
  | TimerStartCommand
  | TimerStopCommand
  | TimerResetCommand
  | TickerUpdateCommand
  | TickerVisibleCommand
  | StateFullCommand;

// ============================================================================
// Message Envelope Types (discriminant field: 'type')
// ============================================================================

export type CommandMessage = {
  type: 'command';
  id: string; // crypto.randomUUID()
  command: Command;
};

export type AckMessage = {
  type: 'ack';
  id: string; // matches CommandMessage.id being acked
};

// ============================================================================
// Message Union (discriminated by 'type' field)
// ============================================================================

export type Message = CommandMessage | AckMessage;
