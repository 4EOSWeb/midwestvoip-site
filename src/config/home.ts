export interface ScenePanel {
  key: string;
  heading: string;
  copy: string;
  lcd: [string, string];
}

export const scenePanels: ScenePanel[] = [
  {
    key: 'Set up',
    heading: 'Configured before it arrives',
    copy: 'Every phone arrives programmed with the right extension, name, voicemail and busy-light keys, and labeled for the desk it belongs on. Your team plugs it in and makes a call.',
    lcd: ['Ext 101 Front desk', 'Ready'],
  },
  {
    key: 'Your number',
    heading: 'Keep the number customers know',
    copy: 'We move your existing numbers from your current carrier and schedule the switch-over with you, so you know exactly when it happens.',
    lcd: ['Porting', 'Scheduled'],
  },
  {
    key: 'Network',
    heading: 'A network ready for voice',
    copy: 'We check your switches, give voice its own VLAN with quality-of-service rules and set up your SIP firewall, so calls stay clear when the office internet is busy.',
    lcd: ['VLAN 20', 'QoS on'],
  },
  {
    key: 'Anywhere',
    heading: 'Calls that follow you',
    copy: "Forward calls to your cell, or answer your desk line from the mobile and desktop apps when you're away. {{VERIFY: apps offered}}",
    lcd: ['Forwarding', 'To mobile'],
  },
  {
    key: 'Support',
    heading: 'Trained, then supported',
    copy: 'We train your team on day one, then stay on call with a monthly support agreement.',
    lcd: ['Support', 'On call'],
  },
];

export const idleLcd: [string, string] = ['Midwest VoIP', 'Ready'];

export const roleLinkText: Record<string, string> = {
  'front-desk': 'See phones for front desks',
  office: 'See phones for office staff',
  manager: 'See phones for managers',
  executive: 'See phones for executives',
  mobile: 'Find a phone for people on the move',
  conference: 'Find a conference room phone',
  'light-use': 'See phones for break rooms and lobbies',
};

export type WorkOrderPart = string | { term: string; text: string };

export const workOrder: WorkOrderPart[][] = [
  ['Forwarding calls to your cell phone'],
  ['On-premise ', { term: 'pbx', text: 'PBX' }, ' installation and configuration'],
  ['Network switch infrastructure installation'],
  ['Busy lamp field (', { term: 'blf', text: 'BLF' }, ') setup on every phone'],
  ['Call queues and ring groups'],
  [{ term: 'sip-firewall', text: 'SIP firewall' }, ' installation and configuration'],
  ['Porting your current phone numbers'],
  ['Analog line conversion for fax machines and alarm systems'],
  [
    { term: 'vlan', text: 'VLAN' },
    ' configuration for voice quality (',
    { term: 'qos', text: 'QoS' },
    ')',
  ],
  ['Mobile and desktop app setup'],
  [
    'Network ',
    { term: 'dns', text: 'DNS' },
    ' configuration and ',
    { term: 'ssl', text: 'SSL' },
    ' installation',
  ],
  ['End-user training'],
];

export interface ProcessStep {
  title: string;
  copy: string;
  duration: string;
}

export const processSteps: ProcessStep[] = [
  {
    title: 'Walkthrough',
    copy: 'We visit or call to learn how calls move through your office today: who answers, who transfers, what happens after hours.',
    duration: '{{VERIFY: walkthrough duration}}',
  },
  {
    title: 'Quote',
    copy: 'An itemized quote: phones, setup, number porting and support, line by line.',
    duration: '{{VERIFY: quote turnaround}}',
  },
  {
    title: 'Configure and label',
    copy: 'We program every phone before it leaves our office and label it for its desk.',
    duration: '{{VERIFY: configuration time}}',
  },
  {
    title: 'Install and switch over',
    copy: 'We install, test every line and move your numbers at a time that works for you.',
    duration: '{{VERIFY: install and switch-over time}}',
  },
  {
    title: 'Train and support',
    copy: 'Hands-on training on day one, then local support whenever you need it.',
    duration: 'Ongoing',
  },
];
