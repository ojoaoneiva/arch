/**
 * Error boundary per panel (M0-B9): a crash in one panel shows a calm message there, the rest of
 * the app keeps working, and a redacted report goes to the local log.
 */
import { Component, type JSX, type ReactNode } from "react";

export interface PanelBoundaryProps {
  readonly name: string;
  readonly message: string;
  readonly retryLabel: string;
  readonly onError: (panel: string, error: Error) => void;
  readonly children: ReactNode;
}

interface State {
  readonly failed: boolean;
}

export class PanelBoundary extends Component<PanelBoundaryProps, State> {
  override state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  override componentDidCatch(error: Error): void {
    this.props.onError(this.props.name, error);
  }

  override render(): ReactNode {
    if (!this.state.failed) return this.props.children;
    return (
      <PanelFailure
        {...this.props}
        onRetry={() => {
          this.setState({ failed: false });
        }}
      />
    );
  }
}

const PanelFailure = ({
  message,
  retryLabel,
  onRetry,
}: Pick<PanelBoundaryProps, "message" | "retryLabel"> & {
  readonly onRetry: () => void;
}): JSX.Element => (
  <div className="app-panel-failure" role="alert">
    <p>{message}</p>
    <button className="app-link-button" onClick={onRetry} type="button">
      {retryLabel}
    </button>
  </div>
);
