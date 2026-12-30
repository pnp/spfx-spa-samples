import * as React from 'react';
import * as strings from 'SimpleSinglePageApplicationStrings';
import styles from './Simple.module.scss';
import welcomeLight from '../assets/welcome-light.png';

export interface ISimpleProps {
  userDisplayName: string;
  siteTitle: string;
  siteUrl: string;
  environmentMessage: string;
}

export default function Simple({
  userDisplayName, siteTitle, siteUrl, environmentMessage
}: ISimpleProps): React.ReactElement {
  return (
    <section className={styles.simple}>
      <div className={styles.welcome}>
        <img alt="" src={welcomeLight} className={styles.welcomeImage} />
        <h2>Well done, {userDisplayName}!</h2>
        <div>{environmentMessage}</div>
        <div>
          {strings.SiteContextLabel} <strong>{siteTitle}</strong> (<a href={siteUrl}>{siteUrl}</a>)
        </div>
      </div>
      <div>
        <h3>Welcome to SharePoint Framework!</h3>
        <p>
          The SharePoint Framework (SPFx) is a pro-code extensibility model for Microsoft 365,
          enabling you to build solutions for Microsoft Copilot, SharePoint, Microsoft Teams,
          and Outlook. It provides automatic single sign-on, automatic hosting, and industry-standard tooling.
        </p>
        <h4>Learn more about SPFx and join the community:</h4>
        <ul className={styles.links}>
          <li><a href="https://aka.ms/spfx" target="_blank" rel="noreferrer">SharePoint Framework (SPFx)</a></li>
          <li><a href="https://aka.ms/spfx/copilot" target="_blank" rel="noreferrer">Build for Microsoft Copilot with SPFx</a></li>
          <li><a href="https://aka.ms/community/calls" target="_blank" rel="noreferrer">Join the Copilot, Microsoft 365 &amp; Power Platform community calls</a></li>
          <li><a href="https://aka.ms/community/samples" target="_blank" rel="noreferrer">Explore Copilot, Microsoft 365 &amp; Power Platform samples</a></li>
          <li><a href="https://aka.ms/community/home" target="_blank" rel="noreferrer">Join the community to learn, share, and connect</a></li>
        </ul>
      </div>
    </section>
  );
}