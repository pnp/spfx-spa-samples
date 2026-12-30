import { type ListName, type Value, type Workspace, type User } from './model';
import { dateInZone } from './dates';

export interface Seed { list: ListName; key: string; values: Record<string, Value>; references?: Partial<Record<'DeviceId' | 'CatalogItemId' | 'RequestId', string>> }
export function createSeeds(now: Date, user: User, zone = 'Etc/UTC', batch = '', shuffle = 0): Seed[] {
  const rows: Seed[] = [];
  const day = dateInZone(now.toISOString(), zone);
  const date = (days: number, hour = 10): string => {
    const d = new Date(`${day}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + days); d.setUTCHours(hour, 0, 0, 0); return d.toISOString();
  };
  const add = (list: ListName, key: string, Title: string, values: Record<string, Value>, references?: Seed['references']): void => { rows.push({ list, key, values: { Title, ...values }, references }); };
  const stories: [string, string, string, Workspace, string][] = [
    ['possibility', 'A small idea. A world of possibility.', 'Innovation', 'Home', 'company-cover'],
    ['perspective', 'A different perspective changes the picture.', 'People', 'Home', 'company-perspective'],
    ['together', 'Good things happen in good company.', 'Culture', 'Home', 'company-inset'],
    ['craft', 'The care behind the work.', 'Innovation', 'Home', 'tech-craft'],
    ['curiosity', 'Make a little room for what if.', 'Culture', 'Home', 'company-edition'],
    ['global', 'Global ambition. A local hello.', 'Community', 'Home', 'company-inset'],
    ['breathing', 'A little breathing room.', 'Wellbeing', 'HRWeb', 'hr-cover'],
    ['paths', 'More than one way to grow.', 'Career', 'HRWeb', 'hr-learning'],
    ['momentum', 'Small answers. Useful momentum.', 'Technology', 'TechWeb', 'tech-cover'],
    ['accessible', 'Better tools include everyone.', 'Accessibility', 'TechWeb', 'tech-craft']
  ];
  const editorial: Record<string, [string, string]> = {
    possibility: ['The next useful thing might begin with a question nobody has asked yet.', 'At a working session, try replacing the polished presentation with one unfinished idea. Invite someone from another discipline to ask the first question. A small experiment, a clear owner, and an honest conversation can make a possibility tangible.'],
    perspective: ['When different perspectives shape the work, possibility gets a little bigger.', 'Accessible work starts before the review. Invite people with different ways of seeing, hearing, moving and thinking into the design process. Write down what you learned, and make one change that removes friction for someone else.'],
    together: ['A good day has room for someone new. Start with a simple hello.', 'An introduction can be a small act of generosity. At your next team gathering, leave a little space for a new colleague to tell you what they are curious about. Connection does not need a large event; it needs a little attention.'],
    craft: ['Thoughtful work is often a collection of small, careful decisions.', 'The helpful error message. The meeting notes someone can read later. The cable that is ready before the presentation. Notice the quiet work that makes another person’s day easier, and share a specific thank-you with the person behind it.'],
    curiosity: ['A useful question can open a door that a familiar answer keeps closed.', 'Choose one familiar process and ask why it works that way. Listen to the people who use it, especially those who find it difficult. Then test a smaller, clearer version together. Curiosity is most useful when it leads to a practical next step.'],
    global: ['Global ambition feels more human when it comes with a local hello.', 'Before your next cross-time-zone meeting, check the working hours for everyone involved. Share context ahead of time, offer an asynchronous way to contribute, and make the decision easy to find afterward. A little consideration brings the world closer.'],
    breathing: ['A thoughtful handover can make it easier to step away—and easier to come back.', 'Good time away starts with clear expectations, not a longer to-do list. Agree what needs an owner, what can wait, and where useful context lives. Keep private reasons private and use the approved absence system for any real request.'],
    paths: ['Growth is not one ladder. Sometimes it starts with a different conversation.', 'Bring one useful question to your next development conversation: what would you like to understand better? Ask for an opportunity to observe, practice, or collaborate. Notice what energizes you, without assuming that everyone wants the same next step.'],
    momentum: ['The right context helps a support conversation move forward.', 'Describe what you were trying to do, what happened instead, and what you have already tried. Include a fictional device reference in this demonstration, but never a password or recovery code. A clear request is a useful starting point, not a perfect diagnosis.'],
    accessible: ['A better setup is one that works for the person using it.', 'Try the tools already available in your approved workplace: captions, keyboard navigation, readable contrast and a comfortable workspace. Ask people what helps rather than making assumptions. For personal accommodations, use your organization’s confidential channel rather than this shared demo.']
  };
  stories.forEach(([key, title, category, Workspace, ImageKey], i) => add('News', key, title, {
    Workspace, Category: category, Summary: editorial[key][0],
    Body: `${title}\n\n${editorial[key][1]}\n\nMake time for a conversation with someone whose work is different from yours. Listen before you solve. Share one practical idea and choose a small next step together.\n\nThis original illustrative story is here to start a conversation. Your site editors can replace it with your own people, ideas and impact.`,
    Published: date(-i - 1), Expires: date(90), ImageKey, ContentOwner: Workspace === 'Home' ? 'Employee communications' : Workspace, ReadMinutes: 3 + i % 4, Featured: i === 0
  }));
  ['The possibility exchange', 'A little room to learn', 'Meet your global community', 'Benefits, made clearer', 'Accessible technology studio', 'Campus connections'].forEach((title, i) => add('Events', `event-${i}`, title, {
    Workspace: i === 3 ? 'HRWeb' : i === 4 ? 'TechWeb' : 'Home', Category: i === 3 ? 'Benefits' : 'Community',
    Summary: 'A useful conversation. A fresh perspective. Something to look forward to.',
    Body: 'Bring one useful question and a little curiosity. This illustrative event can be replaced by an editor in the Events list.\n\nAccessibility: contact the event organizer through your usual internal channel for accommodations. Saving this event is not registration.',
    Starts: date(2 + i * 3, 14), Ends: date(2 + i * 3, 15), Location: i % 2 ? 'Online / Microsoft Teams' : 'Campus commons & online', Capacity: 100 + i * 25
  }));
  [['redmond', 'Redmond', 'United States', 18, 30], ['london', 'London', 'United Kingdom', 47, 25], ['bengaluru', 'Bengaluru', 'India', 69, 54], ['singapore', 'Singapore', 'Singapore', 78, 64]].forEach(([key, title, Country, MapX, MapY]) => add('Offices', String(key), String(title), {
    Country, MapX, MapY, Summary: 'A place to connect, find a quiet corner, and make room for a different perspective. Check local arrival guidance with your host before travelling.'
  }));
  const resources: [string, string, Workspace, string, string][] = [
    ['responsible-ai', 'Responsible AI in your working day', 'HRWeb', 'Learning', 'hr-learning'],
    ['security', 'A more secure working day', 'HRWeb', 'Learning', 'tech-craft'],
    ['benefits', 'Your benefits. Worth a fresh look.', 'HRWeb', 'Benefits', 'hr-cover'],
    ['growth', 'Start a growth conversation', 'HRWeb', 'Career', 'hr-learning'],
    ['time', 'Plan a thoughtful handover', 'HRWeb', 'Life & work', 'hr-inset'],
    ['stock', 'Understand your stock and rewards', 'HRWeb', 'Pay & rewards', 'hr-learning'],
    ['workplace', 'A clearer campus day', 'HRWeb', 'Workplace', 'hr-inset'],
    ['life', 'A new chapter, with support', 'HRWeb', 'Life & work', 'hr-cover'],
    ['device', 'Keep your device up to date', 'TechWeb', 'Device support', 'tech-craft'],
    ['access', 'Find the right app access', 'TechWeb', 'Apps & access', 'tech-cover'],
    ['meeting', 'A smoother hybrid meeting', 'TechWeb', 'Collaboration', 'tech-craft'],
    ['inclusive', 'Make your setup work for you', 'TechWeb', 'Accessibility', 'tech-cover'],
    ['welcome', 'A good place to begin', 'Home', 'Getting started', 'company-inset'],
    ['community', 'Find your community', 'Home', 'Community', 'company-edition']
  ];
  const guidance: Record<string, string> = {
    'responsible-ai': 'Check whether the tool is approved for the information you plan to use. Keep confidential data in approved systems. Review generated content for accuracy, accessibility and potential bias before sharing it.',
    security: 'Use your approved sign-in methods, keep software current, and verify unexpected requests through a known channel. Report suspected compromise through the approved security route; never copy passwords, tokens or recovery codes into a support conversation.',
    benefits: 'Find the current benefits information for your role and location. Note the relevant decision dates and questions, then use the authorized benefits system to review any real eligibility or enrollment. This guide makes no eligibility determination.',
    growth: 'Bring one skill you want to practice and one question to your next development conversation. Agree a practical experiment, identify someone who can offer feedback, and make time to reflect on what you learned.',
    time: 'Agree owners for time-sensitive work, share useful context in an accessible place, and set expectations about your return. The planner in this demo records fictional plans only; submit real absence requests through your approved system.',
    stock: 'Locate the official stock-plan and payroll resources for your region. Check award terms, vesting conditions, taxes and relevant dates in those systems. No personal holdings, salary, tax or banking values are loaded into this demonstration.',
    workplace: 'Confirm the location and arrangements with your host, check accessibility and arrival information, and prepare the approved equipment you need. The workplace selector records a preference, not a booking, presence signal or access grant.',
    life: 'Choose the information relevant to you, without sharing a private reason in this site. Review the current policy and contact the appropriate confidential specialist channel for individual questions. Browsing this guide does not infer a life event.',
    device: 'Save your work, connect the device to power, and check approved update guidance. Allow time for any required restart. If a problem remains, describe the task, symptoms and fictional device reference in a demonstration request.',
    access: 'Identify the application and the business task, confirm the resource owner, and request only the access needed. A request saved here does not grant permissions or create an account. Follow the application owner’s approved process for real access.',
    meeting: 'Check audio, captions, screen sharing and keyboard access before participants arrive. Share the agenda and accessible materials in advance. Offer an asynchronous way to contribute and put decisions somewhere everyone can find.',
    inclusive: 'Explore approved accessibility settings with the person who will use them. Try captions, text size, contrast, keyboard shortcuts and workspace adjustments. Keep individual medical or accommodation details out of shared demo records.',
    welcome: 'Start with the three workspaces: Home for connection, HRWeb for useful guidance, and TechWeb for technology support. Save something useful, open its source list, and see how a real list edit changes the experience.',
    community: 'Look for a conversation, learning session or local event that sparks your curiosity. Open the event for details and save it for later. Downloading its calendar file is a personal reminder, not registration or an invitation.'
  };
  resources.forEach(([key, title, Workspace, Category, ImageKey], i) => add('Resources', key, title, {
    Workspace, Category, ImageKey, Summary: 'A thoughtful starting point. Clear guidance. Your next useful step.',
    Body: `${title}\n\n${guidance[key]}\n\n1. Start with what you need. Write down one useful question before you begin.\n\n2. Review your organization’s current guidance and the resources available to your role and location. This illustrative guide is not company policy or an eligibility decision.\n\n3. Choose a practical next step. If you need help, create a non-confidential demonstration request or use your organization’s approved specialist channel.\n\nMarking this guide reviewed records your own reading progress. It does not certify training, enroll benefits, or change any employee entitlement.`,
    ReadMinutes: 4 + i % 6, Due: date(7 + i)
  }));
  ['Microsoft 365', 'Campus connectivity', 'Identity & access', 'Workplace applications'].forEach((title, i) => add('Services', `service-${i}`, title, {
    Status: i === 1 ? 'Investigating' : 'Operational', Summary: i === 1 ? 'Illustrative campus guest Wi-Fi interruption. Use the wired network where available; the service team is investigating.' : 'No interruption recorded in this site’s service list.',
    Updated: now.toISOString()
  }));
  ['Laptop', 'Phone', 'Headset'].forEach((Kind, i) => add('Devices', `device-${i}`, i === 0 ? 'Surface Laptop' : i === 1 ? 'Work phone' : 'Wireless headset', {
    Kind, Summary: 'Illustrative assigned equipment. This list is not a live device-management feed.', AssetTag: `EH-0482${i}`, OperatingSystem: i === 0 ? 'Windows 11' : i === 1 ? 'Mobile OS' : 'Firmware managed',
    Status: i === 1 ? 'Update available' : 'Ready to work', Checked: now.toISOString(), Refresh: date(180 + i * 30), Battery: 96 - i * 4, OwnerEmail: user.email, Location: 'Your workplace'
  }));
  ['Display', 'Dock', 'Headset', 'Laptop'].forEach((Kind, i) => add('Catalog', `catalog-${i}`, ['27-inch workspace display', 'USB-C workspace dock', 'Wireless collaboration headset', 'Everyday laptop'][i], {
    Kind, Summary: 'A useful addition to your working day. Requests are demonstrations, not purchase orders.', Cost: [349, 229, 179, 1299][i], CurrencyCode: 'USD', LeadDays: 3 + i * 2
  }));
  for (let i = 0; i < 12; i++) {
    const resolved = i > 5;
    add('Requests', `request-${i}`, ['Display connection needs a hand', 'Access to a design workspace', 'A question about benefits guidance', 'A better hybrid meeting setup', 'Workspace display request', 'Growth resources for my next step', 'Dock setup assistance', 'Campus connection restored', 'Getting started with learning', 'Headset configuration', 'Workspace accessibility question', 'Finding the workplace guide'][i], {
      Workspace: [2, 5, 8, 11].includes(i) ? 'HRWeb' : 'TechWeb', Category: i === 4 ? 'Equipment' : i % 2 ? 'Apps & access' : 'General guidance',
      Description: 'Illustrative, non-confidential request. I would appreciate guidance on the next useful step. Please replace this example with fictional demo details only.',
      Status: resolved ? 'Resolved' : i === 4 ? 'Awaiting approval' : i === 1 ? 'Awaiting you' : 'In progress', Priority: 'Normal',
      RequesterEmail: i === 4 ? 'colleague@example.invalid' : user.email, Requested: date(-2 - i * 2), Resolved: resolved ? date(-1 - i) : null,
      Assignee: i % 2 ? 'Workplace support' : 'Employee services', Location: 'Online', Days: 0
    }, i === 4 ? { CatalogItemId: 'catalog-0' } : i === 0 ? { DeviceId: 'device-0' } : undefined);
  }
  for (let i = 0; i < 12; i++) add('Messages', `message-${i}`, 'Initial support update', {
    Body: 'We have recorded this illustrative request. Add useful context here to keep the conversation moving. No notification was sent.', Sent: date(-2 - i * 2, 11)
  }, { RequestId: `request-${i}` });
  for (let i = 0; i < 22; i++) add('Market', `market-${i}`, 'MSFT illustration', { Observed: date(-22 + i, 16), Close: Math.round((384 + i * 0.8 + Math.sin(i) * 3) * 100) / 100, CurrencyCode: 'USD' });
  if (!batch) return rows;
  const prefix = `sample:${batch}:`;
  return rows.map(row => {
    const values = { ...row.values };
    if (row.list === 'Requests' && shuffle % 2) values.Assignee = values.Assignee === 'Employee services' ? 'Workplace support' : 'Employee services';
    return { ...row, key: prefix + row.key, values, references: Object.fromEntries(Object.entries(row.references || {}).map(([field, key]) => [field, prefix + key])) };
  });
}
