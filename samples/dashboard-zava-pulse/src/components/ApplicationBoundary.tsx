import * as React from 'react';
import { type IApplicationProps } from '../application/contracts';
import styles from './Dashboard.module.scss';

export default class ApplicationBoundary extends React.Component<React.PropsWithChildren<Pick<IApplicationProps, 'layout'>>, { error?: Error }> {
  public state: { error?: Error } = {};
  public static getDerivedStateFromError(error: Error): { error: Error } { return { error }; }
  public componentDidCatch(error: Error, info: React.ErrorInfo): void { console.error('Closing Bell rendering failed', error, info.componentStack); }
  public render(): React.ReactNode {
    const content = this.state.error ? <div className={styles.dashboard} data-theme="dark"><section className="error-state" role="alert"><h2>Closing Bell could not render this view</h2><p>{this.state.error.message}</p>
      <button className="tool primary" onClick={() => this.setState({ error: undefined })}>Retry application</button></section></div>
      : this.props.children;
    return this.props.layout === 'viewport' ? <div className={styles.viewport}>{content}</div> : content;
  }
}
