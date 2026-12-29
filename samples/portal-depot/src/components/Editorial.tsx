import * as React from 'react';
import { Button } from '@fluentui/react-components';
import { flag, numeric, optionalText, text } from '../core/contracts';
import { byDate, byOrder, closingSummary, displayDate, minuteTime, money, one, related, rows } from '../ui/domain';
import { StockChart } from './Dashboard';
import { articleImage, articleRoute, Cta, Empty, Eyebrow, Facts, Head, Link, Row, SourceLinks, useDesk } from './shared';
import styles from './DepotPortal.module.scss';

export function Tools(): React.ReactElement {
  const { data, isSelected, selection, busy, settings } = useDesk();
  const tools = rows(data, 'Tools').slice().sort(byOrder);
  return <><Head kicker="Shift desk / Quick issue" title="My Tools." lead={text(settings, 'ToolIntro')} /><div className={styles.toolShelf}>{tools.map(item => {
    const pinned = isSelected('ToolPin', item, flag(item, 'DefaultPinned'));
    return <article key={item.key}><Eyebrow>{pinned ? 'On my counter' : 'On the shelf'}</Eyebrow><h2><Link to={text(item, 'Route')}>{item.title} ↗</Link></h2><p>{text(item, 'Description')}</p><Button disabled={busy} aria-pressed={pinned} onClick={() => void selection('ToolPin', item, !pinned)}>{pinned ? 'Unpin tool' : 'Pin to my counter'}</Button></article>;
  })}</div>{!tools.length && <Empty>No tools registered. Check the Tools list.</Empty>}</>;
}
export function Articles(): React.ReactElement {
  const { data, route, isSelected, selection, busy } = useDesk();
  const items = rows(data, 'Articles').slice().sort(byOrder);
  const article = items.find(item => articleRoute(item) === route || `news-${item.key}` === route);
  if (article) {
    const sections = related(rows(data, 'ArticleSections'), 'Article', article.id).slice().sort(byOrder);
    const image = articleImage(article);
    const target = optionalText(article, 'RelatedRoute'), label = optionalText(article, 'RelatedLabel');
    return <><Head kicker={`${text(article, 'Topic')} / ${displayDate(text(article, 'PublishedOn'))}`} title={article.title} lead={text(article, 'Deck')} /><div className={styles.reading}><article className={styles.prose}>
      {image && <figure className={styles.articleImage}><img src={image} alt={optionalText(article, 'ImageAlt') || ''} /><figcaption>{optionalText(article, 'ImageCaption')}</figcaption></figure>}
      {optionalText(article, 'Quote') && <blockquote>“{text(article, 'Quote')}”</blockquote>}
      {sections.map(section => <section key={section.key}>{text(section, 'SectionKind') !== 'Paragraph' && <h2>{section.title}</h2>}{text(section, 'SectionKind') === 'OrderedList'
        ? <ol>{text(section, 'Body').split('\n').filter(Boolean).map((value, index) => <li key={index}>{value}</li>)}</ol>
        : <p className={styles.userText}>{text(section, 'Body')}</p>}</section>)}
      {!sections.length && <Empty>No body sections are published for this article.</Empty>}
      {target && label && <Cta to={target}>{label}</Cta>}
    </article><aside className={styles.marginNote}><Facts pairs={[['Filed by', text(article, 'AuthorName')], ['Published', displayDate(text(article, 'PublishedOn'))], ...(optionalText(article, 'Edition') ? [['Edition', text(article, 'Edition')] as const] : [])]} />{text(article, 'Kind') !== 'Manual' && <Button disabled={busy} aria-pressed={isSelected('Reading', article)} onClick={() => void selection('Reading', article, !isSelected('Reading', article))}>{isSelected('Reading', article) ? 'Remove from reading list' : 'Save to reading list'}</Button>}<SourceLinks lists={['Articles', 'ArticleSections']} /></aside></div></>;
  }
  if (route === 'handover' || route === 'ceo-letter' || !['newsroom', 'news-reports', 'news-bulletins'].includes(route)) return <><Head kicker="Newsroom / Record unavailable" title="This story is not available." lead="The link may be incorrect or the source record may have been removed." /><Cta to="newsroom">Open newsroom</Cta></>;
  const news = items.filter(item => ['Feature', 'Bulletin'].includes(text(item, 'Kind')));
  const filtered = news.filter(item => route === 'news-reports' ? text(item, 'Kind') === 'Feature' : route === 'news-bulletins' ? text(item, 'Kind') === 'Bulletin' : true);
  const saved = items.filter(item => isSelected('Reading', item));
  return <><Head kicker="Network dispatch / Newsroom" title="Across the yards." lead={`${news.length} published stories from the service network. Manual references and the leadership letter are separate from newsroom counts.`} /><div className={styles.filterBar}>{[['newsroom', 'All stories'], ['news-reports', 'Reports'], ['news-bulletins', 'Bulletins']].map(([to, label]) => <Link key={to} to={to} className={route === to ? styles.selected : undefined}>{label}</Link>)}</div><div className={styles.reading}><section className={styles.storyList}>{filtered.map(item => <article key={item.key}>{articleImage(item) && <Link to={articleRoute(item)}><img src={articleImage(item)} alt={optionalText(item, 'ImageAlt') || ''} /></Link>}<Eyebrow>{text(item, 'Topic')} / {displayDate(text(item, 'PublishedOn'), { year: undefined })}</Eyebrow><h2><Link to={articleRoute(item)}>{item.title}</Link></h2><p>{text(item, 'Deck')}</p><Link to={articleRoute(item)}>Read story →</Link></article>)}{!filtered.length && <Empty>No stories in this filter.</Empty>}</section><aside className={styles.marginNote}><h2>My reading list / {saved.length}</h2>{saved.map(item => <Row key={item.key} to={articleRoute(item)} title={item.title} description={text(item, 'Topic')} />)}{!saved.length && <Empty>Save a story to read it later.</Empty>}<Row to="ceo-letter" title="From the chief executive" /></aside></div></>;
}
export function Dining(): React.ReactElement {
  const { data, depot, settings } = useDesk();
  const dining = one(related(rows(data, 'Dining'), 'Depot', depot.id), 'dining service');
  const menus = related(rows(data, 'Menus'), 'DiningService', dining.id).slice().sort(byDate('MenuDate'));
  const open = numeric(dining, 'OpensMinute'), close = numeric(dining, 'ClosesMinute');
  if (open >= close) throw new Error('Dining opening time must precede closing time.');
  return <><Head kicker={`Workplace dining / ${depot.title}`} title={`Lunch at ${dining.title}`} lead="A week at the counter. Menus are the published edition, not a real-time kitchen feed." /><div className={styles.reading}><section>{menus.map(item => <article className={`${styles.menuRow} ${text(item, 'MenuDate').slice(0, 10) === text(settings, 'EditionDate').slice(0, 10) ? styles.editionMenu : ''}`} key={item.key}><Eyebrow>{displayDate(text(item, 'MenuDate'))}{text(item, 'MenuDate').slice(0, 10) === text(settings, 'EditionDate').slice(0, 10) ? ' / Edition day' : ''}</Eyebrow><h2>{text(item, 'MainDish')}</h2><p>Vegetarian / {text(item, 'VegetarianDish')}</p></article>)}{!menus.length && <Empty>No menus published for this service.</Empty>}</section><aside className={styles.marginNote}><Facts pairs={[['Hours', `${minuteTime(open)}–${minuteTime(close)} local`], ['Crew plate', money(numeric(dining, 'PlatePrice'), text(dining, 'CurrencyCode'))], ['Soup', money(numeric(dining, 'SoupPrice'), text(dining, 'CurrencyCode'))], ['Owner', text(dining, 'OwnerName')]]} /><p>{text(dining, 'ServiceInstructions')}</p><h3>Ingredients & dietary needs</h3><p>Ask the catering crew for the current ingredient sheet before ordering. This app does not supply verified allergen data.</p><SourceLinks lists={['Dining', 'Menus']} /></aside></div></>;
}
export function Treasury(): React.ReactElement {
  const { data, inspect } = useDesk();
  const close = closingSummary(rows(data, 'ShareCloses'));
  return <><Head kicker="Treasury / Illustrative closing-price bulletin" title="ZavaCore shares" lead={`As of ${displayDate(text(close.latest, 'CloseDate'))}. Fresh SharePoint reads do not mean a streaming market-price feed.`} /><div className={styles.reading}><section><p className={styles.signalNumber}>{money(numeric(close.latest, 'ClosePrice'), text(close.latest, 'CurrencyCode'))}</p><p>{close.change > 0 ? '+' : ''}{close.change.toFixed(2)} / {close.percent.toFixed(2)}% from the prior published session.</p><StockChart detailed /></section><aside className={styles.marginNote}><h2>Read the bulletin.</h2><p>Change = latest close − previous close. Percentage = change ÷ previous close × 100. Amounts are stored in major currency units; exact cents are used for the difference.</p><Button onClick={() => inspect('stock')}>Inspect fresh source data</Button><SourceLinks lists={['ShareCloses']} /></aside></div></>;
}
