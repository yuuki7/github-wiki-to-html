"use client";

import { Component, type ReactNode } from "react";

interface Props {
  fallback: string;
  retryLabel: string;
  children: ReactNode;
}

interface State {
  failed: boolean;
}

// Keeps an assistant failure from taking the page with it: a render error
// shows the fallback (with a retry) instead of unmounting the frame. Async
// failures arrive as the chat's status text, not here.
export default class AiErrorBoundary extends Component<Props, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  render(): ReactNode {
    if (!this.state.failed) {
      return this.props.children;
    }
    return (
      <div className="p-3 text-sm text-gray-500">
        <p>{this.props.fallback}</p>
        <button
          type="button"
          className="mt-2 cursor-pointer underline"
          onClick={() => this.setState({ failed: false })}
        >
          {this.props.retryLabel}
        </button>
      </div>
    );
  }
}
